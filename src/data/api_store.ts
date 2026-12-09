import { allPages, ApiError, isStatus, listing, listingDetail, managedProduct, readPhoto, request, toAvailability,
  type AccountSession, type Page, type SessionResponse, type WireListing, type WireListingDetail, type WireProduct, type WireSearch } from './api';
import type { Account, Category, Listing, OwnerShop, ProductInput, PublicShop, Review, ShopInfo, ShopRecord } from './models';

type SessionKind = 'guest' | 'shopper' | 'admin';
const storageKey = (kind: SessionKind) => `lokalens.session.${kind}`;

function loadSession(kind: SessionKind): SessionResponse | undefined {
  try {
    const session = JSON.parse(sessionStorage.getItem(storageKey(kind)) ?? 'null') as SessionResponse | null;
    if (session && typeof session.access_token === 'string' && Date.parse(session.expires_at) > Date.now()) return session;
    sessionStorage.removeItem(storageKey(kind));
  } catch {
    // The current session also works when browser storage is unavailable.
  }
}

function writeSession(kind: SessionKind, session?: SessionResponse) {
  try {
    if (session) sessionStorage.setItem(storageKey(kind), JSON.stringify(session));
    else sessionStorage.removeItem(storageKey(kind));
  } catch {
    // Tokens remain available in memory.
  }
}

export class ApiStore {
  private sessions = { guest: loadSession('guest'), shopper: loadSession('shopper'), admin: loadSession('admin') };
  private listeners = new Set<() => void>();
  private version = 0;
  private guestStarting?: Promise<SessionResponse>;
  private favoriteRequest = 0;
  private shopRequest = 0;

  account: Account | null = null;
  accountShop?: OwnerShop;
  profileLoading = !!this.sessions.shopper;
  profileError: unknown;
  shopLoading = false;
  shopError: unknown;
  favorites: Listing[] = [];
  catalogRevision = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  snapshot = () => this.version;

  private update() {
    this.version += 1;
    this.listeners.forEach((listener) => listener());
  }

  get adminSignedIn() { return !!this.sessions.admin; }
  get shopperScope() { return this.sessions.shopper?.access_token ? this.account?.id ?? 'restoring' : 'guest'; }
  get hasUnseenShopApproval() { return this.accountShop?.approval_unseen ?? false; }

  private setSession(kind: SessionKind, session?: SessionResponse) {
    const credential = session && { access_token: session.access_token, expires_at: session.expires_at };
    this.sessions[kind] = credential;
    writeSession(kind, credential);
  }

  private clearSession(kind: SessionKind) {
    this.setSession(kind);
    if (kind === 'shopper') {
      this.account = null;
      this.accountShop = undefined;
      this.profileLoading = false;
      this.profileError = undefined;
      this.shopLoading = false;
      this.shopError = undefined;
      this.shopRequest++;
    }
    if (kind !== 'admin') {
      this.favorites = [];
      this.favoriteRequest++;
    }
    this.update();
  }

  private async authenticated<T>(kind: SessionKind, action: (token: string) => Promise<T>) {
    const token = this.sessions[kind]?.access_token;
    if (!token) throw new ApiError(401, 'session_required', 'Sign in to continue.');
    try {
      return await action(token);
    } catch (error) {
      if (isStatus(error, 401) && this.sessions[kind]?.access_token === token) this.clearSession(kind);
      throw error;
    }
  }

  async restoreProfile() {
    const stored = this.sessions.shopper;
    if (!stored) {
      await this.refreshFavorites().catch(() => undefined);
      return;
    }

    this.profileLoading = true;
    this.profileError = undefined;
    this.update();
    try {
      const account = await this.authenticated('shopper', (token) => request<Account>('/me', { token }));
      if (this.sessions.shopper !== stored) return;
      this.account = account;
      this.profileLoading = false;
      this.shopLoading = true;
      this.update();
      await Promise.all([this.refreshShop(), this.refreshFavorites().catch(() => undefined)]);
    } catch (error) {
      if (this.sessions.shopper !== stored) return;
      this.profileLoading = false;
      this.profileError = error;
      this.update();
    }
  }

  async refreshShop() {
    if (!this.account) return;
    const revision = ++this.shopRequest;
    this.shopLoading = true;
    this.shopError = undefined;
    this.update();
    try {
      const shop = await this.authenticated('shopper', (token) => request<OwnerShop>('/owner/shop', { token }));
      if (revision === this.shopRequest) this.accountShop = shop;
    } catch (error) {
      if (revision !== this.shopRequest) return;
      if (isStatus(error, 404)) this.accountShop = undefined;
      else this.shopError = error;
    } finally {
      if (revision === this.shopRequest) {
        this.shopLoading = false;
        this.update();
      }
    }
  }

  private async signInShopper(path: string, body: object) {
    if (this.guestStarting) await this.guestStarting.catch(() => undefined);
    const guest = this.sessions.guest;
    let session: AccountSession;
    try {
      session = await request(path, { method: 'POST', body, token: guest?.access_token });
    } catch (error) {
      if (error instanceof ApiError && error.code === 'guest_session_invalid' && this.sessions.guest === guest) {
        this.clearSession('guest');
        session = await request(path, { method: 'POST', body });
      } else throw error;
    }
    this.setSession('guest');
    this.setSession('shopper', session);
    this.account = session.account;
    this.accountShop = undefined;
    this.shopLoading = true;
    this.profileLoading = false;
    this.profileError = undefined;
    this.update();
    await Promise.all([this.refreshShop(), this.refreshFavorites().catch(() => undefined)]);
  }

  register(email: string, password: string, displayName: string) {
    return this.signInShopper('/auth/register', { email, password, display_name: displayName.trim() });
  }

  async signIn(email: string, password: string, admin = false) {
    const body = { email, password };
    if (!admin) return this.signInShopper('/auth/login', body);
    this.setSession('admin', await request<AccountSession>('/admin/auth/login', { method: 'POST', body }));
    this.update();
  }

  async demoAdminAvailable(signal: AbortSignal) {
    try {
      await request<void>('/admin/auth/demo', { signal });
      return true;
    } catch (error) {
      if (isStatus(error, 404)) return false;
      throw error;
    }
  }

  async signInDemoAdmin() {
    this.setSession('admin', await request<AccountSession>('/admin/auth/demo', { method: 'POST' }));
    this.update();
  }

  async signOut(admin = false) {
    const kind = admin ? 'admin' : 'shopper';
    const session = this.sessions[kind];
    try {
      if (session) await this.authenticated(kind, (token) => request<void>('/auth/logout', { method: 'POST', token }));
    } catch (error) {
      if (!isStatus(error, 401)) throw error;
    }
    if (this.sessions[kind] === session) this.clearSession(kind);
  }

  async updateDisplayName(display_name: string) {
    this.account = await this.authenticated('shopper', (token) => request<Account>('/me', {
      method: 'PATCH', token, body: { display_name },
    }));
    this.update();
  }

  async categories(signal: AbortSignal) {
    const response = await request<{ items: Category[] }>('/categories', { signal });
    return response.items;
  }

  async browse(q: string, categoryId: number | undefined, shopId: number | undefined, signal: AbortSignal) {
    return (await allPages((cursor) => request<Page<WireListing>>('/products', {
      signal, query: { q: q || undefined, category_id: categoryId, shop_id: shopId, cursor, limit: 100 },
    }))).map(listing);
  }

  async publicListing(id: number, signal: AbortSignal) {
    try {
      return listingDetail(await request<WireListingDetail>(`/products/${id}`, { signal }));
    } catch (error) {
      if (isStatus(error, 404)) return null;
      throw error;
    }
  }

  async publicShop(id: number, signal: AbortSignal) {
    try {
      return await request<PublicShop>(`/shops/${id}`, { signal });
    } catch (error) {
      if (isStatus(error, 404)) return null;
      throw error;
    }
  }

  async search(query: string) {
    const response = await request<WireSearch>('/searches', { method: 'POST', body: { query } });
    return { ...response, preview: response.preview.map(listing) };
  }

  async searchResults(id: string, signal: AbortSignal) {
    return (await allPages((cursor) => request<Page<WireListing>>(`/searches/${id}/products`, {
      signal, query: { cursor, limit: 100 },
    }))).map(listing);
  }

  private ensureGuest() {
    if (this.sessions.guest && Date.parse(this.sessions.guest.expires_at) > Date.now()) return Promise.resolve(this.sessions.guest);
    this.guestStarting ??= request<SessionResponse>('/auth/guest', { method: 'POST' })
      .then((session) => { this.setSession('guest', session); return session; })
      .finally(() => { this.guestStarting = undefined; });
    return this.guestStarting;
  }

  async refreshFavorites() {
    const kind = this.sessions.shopper ? 'shopper' : 'guest';
    if (!this.sessions[kind]) return;
    const revision = ++this.favoriteRequest;
    const items = await allPages((cursor) => this.authenticated(kind, (token) => request<Page<WireListing>>('/favorites', {
      token, query: { cursor, limit: 100 },
    }))).catch((error) => {
      if (isStatus(error, 401)) return;
      throw error;
    });
    if (!items || revision !== this.favoriteRequest) return;
    this.favorites = items.map(listing);
    this.update();
  }

  isFavorite(id: number) { return this.favorites.some(({ product }) => product.id === id); }

  async toggleFavorite(item: Listing) {
    const id = item.product.id;
    const kind = this.sessions.shopper ? 'shopper' : 'guest';
    const removing = this.isFavorite(id);
    const change = () => this.authenticated(kind, (token) => request<void>(`/favorites/${id}`, {
      token, method: removing ? 'DELETE' : 'PUT',
    }));
    if (kind === 'guest') await this.ensureGuest();
    try {
      await change();
    } catch (error) {
      if (kind !== 'guest' || !isStatus(error, 401)) throw error;
      await this.ensureGuest();
      await change();
    }
    if (!this.sessions[kind] || (kind === 'guest' && this.sessions.shopper)) return;
    this.favoriteRequest++;
    const retained = this.favorites.filter(({ product }) => product.id !== id);
    this.favorites = removing ? retained : [item, ...retained];
    this.update();
  }

  async saveShop(info: ShopInfo) {
    const current = this.accountShop;
    const path = current?.review_status === 'declined' ? '/owner/shop/resubmit' : '/owner/shop';
    const method = current?.review_status === 'approved' ? 'PATCH' : 'POST';
    const shop = await this.authenticated('shopper', (token) => request<OwnerShop>(path, { token, method, body: info }));
    this.shopRequest++;
    this.accountShop = shop;
    this.shopLoading = false;
    this.shopError = undefined;
    this.changedCatalog();
  }

  async acknowledgeShopApproval() {
    await this.authenticated('shopper', (token) => request<void>('/owner/shop/approval-acknowledgement', { method: 'PUT', token }));
    this.shopRequest++;
    this.shopLoading = false;
    if (this.accountShop) this.accountShop = { ...this.accountShop, approval_unseen: false };
    this.update();
  }

  async ownerProducts(signal: AbortSignal) {
    return (await allPages((cursor) => this.authenticated('shopper', (token) => request<Page<WireProduct>>('/owner/products', {
      token, signal, query: { cursor, limit: 100 },
    })))).map(managedProduct);
  }

  async ownerProduct(id: number, signal: AbortSignal) {
    return managedProduct(await this.authenticated('shopper', (token) => request<WireProduct>(`/owner/products/${id}`, { token, signal })));
  }

  async uploadPhoto(file: File) {
    const body = new FormData();
    body.set('file', file);
    return (await this.authenticated('shopper', (token) => request<{ id: string }>('/owner/product-photos', {
      method: 'POST', token, body,
    }))).id;
  }

  photo(id: string, signal: AbortSignal) {
    return this.authenticated('shopper', (token) => readPhoto(id, token, signal));
  }

  async saveProduct(info: ProductInput, id: number | undefined, publish: boolean) {
    const { name, description, category_id, price, photoId, availability } = info;
    const body = { name, description, category_id, price_centavos: price, photo_id: photoId, availability: toAvailability(availability) };
    await this.authenticated('shopper', (token) => id === undefined
      ? request('/owner/products', { method: 'POST', token, body: { ...body, publication: publish ? 'published' : 'draft' } })
      : request(`/owner/products/${id}`, { method: 'PATCH', token, body: { ...body, publish } }));
    this.changedCatalog();
  }

  async setPublication(id: number, publication: 'published' | 'unpublished') {
    await this.authenticated('shopper', (token) => request(`/owner/products/${id}/publication`, {
      method: 'PUT', token, body: { publication },
    }));
    this.changedCatalog();
  }

  adminShops(q: string, hidden: boolean | undefined, review: Review | undefined, signal: AbortSignal) {
    return allPages((cursor) => this.authenticated('admin', (token) => request<Page<ShopRecord>>('/admin/shops', {
      token, signal, query: { q: q || undefined, hidden, review_status: review, cursor, limit: 100 },
    })));
  }

  async adminProducts(q: string, hidden: boolean | undefined, signal: AbortSignal) {
    return (await allPages((cursor) => this.authenticated('admin', (token) => request<Page<WireProduct>>('/admin/products', {
      token, signal, query: { q: q || undefined, hidden, cursor, limit: 100 },
    })))).map(managedProduct);
  }

  adminShop(id: number, signal: AbortSignal) {
    return this.authenticated('admin', (token) => request<ShopRecord>(`/admin/shops/${id}`, { token, signal }));
  }

  async adminProduct(id: number, signal: AbortSignal) {
    return managedProduct(await this.authenticated('admin', (token) => request<WireProduct>(`/admin/products/${id}`, { token, signal })));
  }

  async reviewShop(id: number, review: Exclude<Review, 'pending'>, note: string) {
    await this.authenticated('admin', (token) => request(`/admin/shops/${id}/review`, {
      token, method: 'PATCH', body: { review_status: review, review_note: note.trim() || null },
    }));
    this.changedCatalog();
    if (this.accountShop?.id === id) await this.refreshShop();
  }

  async setHidden(id: number, isShop: boolean, hidden: boolean) {
    await this.authenticated('admin', (token) => request(`/admin/${isShop ? 'shops' : 'products'}/${id}/visibility`, {
      token, method: 'PUT', body: { hidden },
    }));
    this.changedCatalog();
    if (isShop && this.accountShop?.id === id) await this.refreshShop();
  }

  private changedCatalog() {
    this.catalogRevision++;
    this.update();
    void this.refreshFavorites().catch(() => undefined);
  }
}

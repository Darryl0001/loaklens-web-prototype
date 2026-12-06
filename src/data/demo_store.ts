import { categories, demoAccounts, seedProducts, seedShops } from './fixtures';
import type { Account, Listing, Product, ProductInfo, Publication, Review, SearchResult, Shop, ShopInfo } from './models';
import { parseQuery, searchTerms } from './search';

export class DemoStore {
  private accounts = new Map(demoAccounts.map((account) => [account.id, account]));
  private shops = new Map(seedShops.map((shop) => [shop.id, shop]));
  private products = new Map(seedProducts.map((product) => [product.id, product]));
  private saved = new Map<number, Set<number>>();
  private approvals = new Set<number>();
  private listeners = new Set<() => void>();
  private version = 0;
  private nextAccount = 6;
  private nextShop = 9;
  private nextProduct = 17;
  account: Account | null = null;
  adminSignedIn = false;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  snapshot = () => this.version;

  private update() {
    this.version += 1;
    this.listeners.forEach((listener) => listener());
  }

  get accountShop() {
    return [...this.shops.values()].find((shop) => shop.owner_id === this.account?.id);
  }

  get ownerProducts() {
    return [...this.products.values()].filter((product) => product.shop_id === this.accountShop?.id);
  }

  get hasUnseenShopApproval() {
    const shop = this.accountShop;
    return !!shop && this.approvals.has(shop.id);
  }

  acknowledgeShopApproval() {
    const shop = this.accountShop;
    if (shop && this.approvals.delete(shop.id)) this.update();
  }

  publicShop(id: number) {
    const shop = this.shops.get(id);
    return shop?.review === 'approved' && !shop.hidden ? shop : undefined;
  }

  publicListing(id: number): Listing | undefined {
    const product = this.products.get(id);
    if (!product || product.hidden || product.publication !== 'published') return;
    const shop = this.publicShop(product.shop_id);
    if (shop) return { product, shop };
  }

  private listings(ids: Iterable<number>) {
    return [...ids].map((id) => this.publicListing(id)).filter((listing) => listing !== undefined);
  }

  resolve(result: SearchResult) {
    return this.listings(result.ids);
  }

  private searchText({ product, shop }: Listing) {
    const category = categories.find(({ id }) => id === product.category_id);
    return `${product.name} ${product.description} ${category?.name ?? ''} ${shop.name}`.toLowerCase();
  }

  browse(keyword = '', categoryId?: number, shopId?: number) {
    const terms = searchTerms(keyword);
    return this.listings(this.products.keys()).filter((listing) =>
      (categoryId === undefined || listing.product.category_id === categoryId) &&
      (shopId === undefined || listing.shop.id === shopId) &&
      terms.every((term) => this.searchText(listing).includes(term)),
    );
  }

  async search(query: string): Promise<SearchResult> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const parsed = parseQuery(query);
    const ranked = this.listings(this.products.keys())
      .filter((listing) => parsed.terms.every((term) => this.searchText(listing).includes(term)) &&
        parsed.accepts(listing.product.price, listing.product.description))
      .map(({ product }) => ({
        id: product.id,
        score: parsed.terms.filter((term) => product.name.toLowerCase().includes(term)).length,
      }))
      .sort((a, b) => b.score - a.score || a.id - b.id);
    return { query, ids: ranked.map(({ id }) => id) };
  }

  get favorites() {
    return this.listings([...(this.saved.get(this.account?.id ?? 0) ?? [])].reverse());
  }

  isFavorite(id: number) {
    return this.saved.get(this.account?.id ?? 0)?.has(id) ?? false;
  }

  toggleFavorite(id: number) {
    if (!this.publicListing(id)) return;
    const key = this.account?.id ?? 0;
    const ids = this.saved.get(key) ?? new Set<number>();
    if (!ids.delete(id)) ids.add(id);
    this.saved.set(key, ids);
    this.update();
  }

  register(email: string, password: string, name: string) {
    const normalized = email.trim().toLowerCase();
    if ([...this.accounts.values()].some((account) => account.email === normalized)) {
      throw new Error('An account already uses this email.');
    }
    const account = { id: this.nextAccount++, email: normalized, password, display_name: name.trim() };
    this.accounts.set(account.id, account);
    this.startAccountSession(account);
  }

  signIn(email: string, password: string, admin = false) {
    const account = [...this.accounts.values()].find((item) =>
      item.email === email.trim().toLowerCase() && item.password === password && !!item.admin === admin);
    if (!account) throw new Error('Check your email and password and try again.');
    if (!admin) {
      this.startAccountSession(account);
      return;
    }
    this.adminSignedIn = true;
    this.update();
  }

  private startAccountSession(account: Account) {
    this.account = account;
    this.saved.set(account.id, new Set([...(this.saved.get(account.id) ?? []), ...(this.saved.get(0) ?? [])]));
    this.saved.delete(0);
    this.update();
  }

  signOut(admin = false) {
    if (admin) this.adminSignedIn = false;
    else this.account = null;
    this.update();
  }

  updateDisplayName(name: string) {
    if (!this.account) throw new Error('Sign in to edit your profile.');
    if (!name.trim()) throw new Error('Enter a display name.');
    const updated = { ...this.account, display_name: name.trim() };
    this.accounts.set(updated.id, updated);
    this.account = updated;
    this.update();
  }

  saveShop(info: ShopInfo) {
    if (!this.account) throw new Error('Sign in to manage your shop.');
    const existing = this.accountShop;
    if (existing?.review === 'pending') throw new Error('This shop is already pending review.');
    const shop: Shop = {
      id: existing?.id ?? this.nextShop++,
      owner_id: this.account.id,
      hidden: existing?.hidden ?? false,
      review: existing?.review === 'approved' ? 'approved' : 'pending',
      review_note: '',
      ...info,
    };
    this.shops.set(shop.id, shop);
    this.update();
  }

  private approvedShop() {
    const shop = this.accountShop;
    if (shop?.review !== 'approved') throw new Error('Your shop needs approval to manage listings.');
    return shop;
  }

  private ownedProduct(id: number, shop: Shop) {
    const product = this.products.get(id);
    if (product?.shop_id !== shop.id) throw new Error('This listing is unavailable.');
    return product;
  }

  saveProduct(info: ProductInfo, id?: number, publish = false) {
    const shop = this.approvedShop();
    if (info.price === null || info.price < 0) throw new Error('Enter a valid price.');
    const existing = id === undefined ? undefined : this.ownedProduct(id, shop);
    const product: Product = {
      id: existing?.id ?? this.nextProduct++,
      shop_id: shop.id,
      publication: publish ? 'published' : existing?.publication ?? 'draft',
      hidden: existing?.hidden ?? false,
      ...info,
    };
    this.products.set(product.id, product);
    this.update();
  }

  setPublication(id: number, publication: Publication) {
    const product = this.ownedProduct(id, this.approvedShop());
    if (publication === 'published' && (product.price === null || product.price < 0)) {
      throw new Error('Add a price before publishing this product.');
    }
    this.products.set(id, { ...product, publication });
    this.update();
  }

  private requireAdmin() {
    if (!this.adminSignedIn) throw new Error('Sign in as an admin.');
  }

  get adminShops() {
    this.requireAdmin();
    return [...this.shops.values()];
  }

  get adminProducts() {
    this.requireAdmin();
    return [...this.products.values()];
  }

  reviewShop(id: number, review: Exclude<Review, 'pending'>, note: string) {
    this.requireAdmin();
    const shop = this.shops.get(id);
    if (shop?.review !== 'pending') throw new Error('This shop is no longer pending review.');
    this.shops.set(id, { ...shop, review, review_note: note.trim() });
    if (review === 'approved') this.approvals.add(id);
    this.update();
  }

  setHidden(id: number, isShop: boolean, hidden: boolean) {
    this.requireAdmin();
    if (isShop) {
      const shop = this.shops.get(id);
      if (!shop) throw new Error('This shop is unavailable.');
      this.shops.set(id, { ...shop, hidden });
    } else {
      const product = this.products.get(id);
      if (!product) throw new Error('This listing is unavailable.');
      this.products.set(id, { ...product, hidden });
    }
    this.update();
  }
}

import type { Account, Availability, Listing, ListingDetail, Product, ProductSummary, PublicShop, SearchResult } from './models';

const origin = (import.meta.env.VITE_API_ORIGIN ?? '').trim().replace(/\/+$/, '');
const prefix = '/api/v1';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

export function isStatus(error: unknown, ...statuses: number[]) {
  return error instanceof ApiError && statuses.includes(error.status);
}

type Query = Record<string, string | number | boolean | undefined>;
type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  token?: string;
  body?: object;
  query?: Query;
  signal?: AbortSignal;
};

export function apiUrl(path: string) {
  return origin + path;
}

async function send(path: string, options: Options = {}) {
  const { method = 'GET', token, body, signal, query } = options;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) params.set(key, String(value));
  }
  const headers = new Headers();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const form = body instanceof FormData;
  if (body && !form) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(apiUrl(prefix + path + (params.size ? `?${params}` : '')), {
      method, headers, signal, credentials: 'omit', cache: 'no-store',
      body: form ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, 'connection_error', 'Couldn’t reach Lokalens. Check that the API is running and try again.');
  }
  if (response.ok) return response;

  const payload = await response.json().catch(() => null);
  const error = payload?.error;
  const message = error?.details?.[0]?.message ?? error?.message ??
    (response.status >= 500 ? 'Lokalens is temporarily unavailable. Try again.' : 'Lokalens couldn’t complete the request.');
  throw new ApiError(response.status, error?.code ?? 'request_failed', message);
}

export async function request<T>(path: string, options?: Options): Promise<T> {
  const response = await send(path, options);
  if (response.status === 204) return undefined as T;
  try {
    return await response.json() as T;
  } catch {
    throw new ApiError(response.status, 'invalid_response', 'Lokalens returned an unreadable response.');
  }
}

export async function readPhoto(id: string, token: string, signal: AbortSignal) {
  return (await send(`/product-photos/${encodeURIComponent(id)}`, { token, signal })).blob();
}

export interface Page<T> {
  items: T[];
  total_items: number;
  next_cursor: string | null;
}

export async function allPages<T>(load: (cursor?: string) => Promise<Page<T>>) {
  const items: T[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await load(cursor);
    items.push(...page.items);
    cursor = page.next_cursor ?? undefined;
    if (cursor) {
      if (seen.has(cursor)) throw new Error('Lokalens returned the same page twice.');
      seen.add(cursor);
    }
  } while (cursor);
  return items;
}

type WireAvailability = 'in_stock' | 'out_of_stock' | null;
type WireProductSummary = {
  id: number;
  name: string;
  category_id: number;
  price_centavos: number | null;
  photo_url: string | null;
  availability: WireAvailability;
};

export type WireListing = WireProductSummary & { shop: { id: number; name: string } };
export type WireListingDetail = WireProductSummary & { description: string | null; shop: PublicShop };
export type WireProduct = WireProductSummary & Pick<Product, 'shop_id' | 'publication' | 'hidden' | 'photo_id'> & {
  description: string | null;
};
export type WireSearch = Omit<SearchResult, 'preview'> & { preview: WireListing[] };

export interface SessionResponse {
  access_token: string;
  expires_at: string;
}

export interface AccountSession extends SessionResponse {
  account: Account;
}

export function toAvailability(value: Availability | null): WireAvailability {
  if (value === null) return null;
  return value === 'inStock' ? 'in_stock' : 'out_of_stock';
}

function productSummary(product: WireProductSummary): ProductSummary {
  const { id, name, category_id, price_centavos, photo_url, availability } = product;
  return {
    id, name, category_id, price: price_centavos, photo: photo_url ? apiUrl(photo_url) : null,
    availability: availability === null ? null : availability === 'in_stock' ? 'inStock' : 'outOfStock',
  };
}

export function listing(row: WireListing): Listing {
  return { product: productSummary(row), shop: row.shop };
}

export function listingDetail(row: WireListingDetail): ListingDetail {
  return { product: { ...productSummary(row), description: row.description ?? '' }, shop: row.shop };
}

export function managedProduct(row: WireProduct): Product {
  const { shop_id, publication, hidden, photo_id } = row;
  return { ...productSummary(row), description: row.description ?? '', shop_id, publication, hidden, photo_id };
}

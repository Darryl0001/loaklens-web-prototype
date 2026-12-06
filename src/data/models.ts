export type Review = 'pending' | 'approved' | 'declined';
export type Publication = 'draft' | 'published' | 'unpublished';
export type Availability = 'inStock' | 'outOfStock';

export interface Account {
  id: number;
  email: string;
  password: string;
  display_name: string;
  admin?: boolean;
}

export interface ShopInfo {
  name: string;
  address: string;
  description: string;
  contact_name: string;
  phone: string;
}

export interface Shop extends ShopInfo {
  id: number;
  owner_id: number;
  review: Review;
  review_note: string;
  hidden: boolean;
}

export interface ProductInfo {
  name: string;
  category_id: number;
  price: number | null;
  description: string;
  photo: string | null;
  photo_name?: string;
  availability: Availability | null;
}

export interface Product extends ProductInfo {
  id: number;
  shop_id: number;
  publication: Publication;
  hidden: boolean;
}

export interface Listing {
  product: Product;
  shop: Shop;
}

export interface SearchResult {
  query: string;
  ids: number[];
}

export const availabilityLabels = {
  inStock: 'In stock',
  outOfStock: 'Out of stock',
};

export const publications: Publication[] = ['draft', 'published', 'unpublished'];

export function availabilityLabel(value: Availability | null) {
  return value ? availabilityLabels[value] : 'Availability unspecified';
}

export function formatPrice(centavos: number | null) {
  if (centavos === null) return 'Price unspecified';
  const fraction = centavos % 100;
  return `₱${Math.trunc(centavos / 100).toLocaleString('en-PH')}${fraction ? `.${String(fraction).padStart(2, '0')}` : ''}`;
}

export function resultCount(count: number) {
  return count === 1 ? '1 product' : `${count} products`;
}

export function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

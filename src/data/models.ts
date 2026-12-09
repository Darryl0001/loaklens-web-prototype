export type Review = 'pending' | 'approved' | 'declined';
export type Publication = 'draft' | 'published' | 'unpublished';
export type Availability = 'inStock' | 'outOfStock';

export interface Account {
  id: number;
  email: string;
  display_name: string;
  role: 'shopper' | 'admin';
}

export interface Category { id: number; name: string }

export interface ShopInfo {
  name: string;
  address: string;
  description: string;
  contact_name: string;
  phone: string;
}

export interface PublicShop {
  id: number;
  name: string;
  address: string;
  description: string | null;
  contact_name: string | null;
  phone: string | null;
}

export interface ShopRecord extends PublicShop {
  review_status: Review;
  review_note: string | null;
  hidden: boolean;
}

export interface OwnerShop extends ShopRecord { approval_unseen: boolean }

export interface ProductSummary {
  id: number;
  name: string;
  category_id: number;
  price: number | null;
  photo: string | null;
  availability: Availability | null;
}

export interface ProductDetail extends ProductSummary { description: string }

export interface Product extends ProductDetail {
  shop_id: number;
  publication: Publication;
  hidden: boolean;
  photo_id: string | null;
}

export interface ProductInput {
  name: string;
  description: string;
  category_id: number;
  price: number;
  availability: Availability | null;
  photoId: string | null;
}

export interface Listing {
  product: ProductSummary;
  shop: Pick<PublicShop, 'id' | 'name'>;
}

export interface ListingDetail extends Listing { product: ProductDetail; shop: PublicShop }

export interface SearchResult {
  search_id: string;
  query: string;
  expires_at: string;
  total_matches: number;
  preview: Listing[];
  reply: string;
  reply_source: 'groq' | 'template';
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

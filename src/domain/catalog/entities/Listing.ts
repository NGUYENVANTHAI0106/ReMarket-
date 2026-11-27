export interface Listing {
  id: string;
  sellerId: string;
  categoryId: string;
  title: string;
  description: string;
  price: number;
  condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  city: string;
  status: 'draft' | 'published' | 'hidden' | 'sold';
  version: number;
  createdAt: string;
  updatedAt: string;
  images: string[];
}

export interface ListingQuery {
  keyword?: string;
  categoryId?: string;
  condition?: Listing['condition'];
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page: number;
  pageSize: number;
}

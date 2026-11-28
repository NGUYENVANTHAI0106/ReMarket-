export interface Listing {
  id: string;
  sellerId: string;
  sellerDisplayName?: string;
  categoryId: string;
  title: string;
  description: string;
  price: number;
  condition: 'new' | 'like_new' | 'good' | 'fair' | 'poor';
  city: string;
  status: 'draft' | 'pending' | 'published' | 'hidden' | 'sold';
  version: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  isLocal?: boolean;
  images: string[];
}

export interface Category {
  id: string;
  name: string;
}

export interface ListingImageUpload {
  uri: string;
  mimeType?: string;
  fileName?: string;
  fileSize?: number;
  base64?: string | null;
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

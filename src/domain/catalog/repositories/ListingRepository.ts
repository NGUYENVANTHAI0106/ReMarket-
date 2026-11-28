import { Category, Listing, ListingImageUpload, ListingQuery } from '../entities/Listing';

export interface Paginated<T> {
  items: T[];
  hasMore: boolean;
}

export interface ListingDraftInput {
  title: string;
  description: string;
  price: number;
  condition: Listing['condition'];
  categoryId: string;
  city: string;
  imagePaths?: string[];
  imageUploads?: ListingImageUpload[];
}

export interface ListingRepository {
  list(query: ListingQuery): Promise<Paginated<Listing>>;
  listMine(): Promise<Listing[]>;
  listCategories(): Promise<Category[]>;
  getById(id: string): Promise<Listing | null>;
  uploadImage(listingId: string, image: ListingImageUpload, position: number): Promise<string>;
  deleteUploadedImages(storagePaths: string[]): Promise<void>;
  getImageUrl(storagePath: string): Promise<string>;
  createDraft(input: ListingDraftInput): Promise<Listing>;
  publish(draftId: string): Promise<Listing>;
  update(id: string, input: ListingDraftInput, baseVersion: number): Promise<Listing>;
  hide(id: string): Promise<Listing>;
  markSold(id: string): Promise<Listing>;
}

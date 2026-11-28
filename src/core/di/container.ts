import { SupabaseAuthRepository } from '@/data/repositories/SupabaseAuthRepository';
import { GetCurrentUserUseCase } from '@/domain/auth/use-cases/GetCurrentUser';
import { SignInUseCase } from '@/domain/auth/use-cases/SignIn';
import { SignUpUseCase } from '@/domain/auth/use-cases/SignUp';
import { ResetPasswordUseCase } from '@/domain/auth/use-cases/ResetPassword';
import { SignOutUseCase } from '@/domain/auth/use-cases/SignOut';
import { SupabaseListingRepository } from '@/data/repositories/SupabaseListingRepository';
import { SearchListingsUseCase } from '@/domain/catalog/use-cases/SearchListings';
import { GetListingByIdUseCase } from '@/domain/catalog/use-cases/GetListingById';
import { GetMyListingsUseCase } from '@/domain/catalog/use-cases/GetMyListings';
import { ListCategoriesUseCase } from '@/domain/catalog/use-cases/ListCategories';
import { CreateListingUseCase } from '@/domain/listing/use-cases/CreateListing';
import { GetListingImageUrlUseCase } from '@/domain/listing/use-cases/GetListingImageUrl';
import { DeleteUploadedImagesUseCase } from '@/domain/listing/use-cases/DeleteUploadedImages';
import { HideListingUseCase } from '@/domain/listing/use-cases/HideListing';
import { MarkListingSoldUseCase } from '@/domain/listing/use-cases/MarkListingSold';
import { PublishListingUseCase } from '@/domain/listing/use-cases/PublishListing';
import { UpdateListingUseCase } from '@/domain/listing/use-cases/UpdateListing';
import { UploadListingImageUseCase } from '@/domain/listing/use-cases/UploadListingImage';
import { SupabaseStreamingAIRepository } from '@/data/remote/edge-functions/SupabaseStreamingAIRepository';
import { StreamListingSuggestionUseCase } from '@/domain/ai/use-cases/StreamListingSuggestion';
import { SupabaseFavoriteRepository } from '@/data/repositories/SupabaseFavoriteRepository';
import { ToggleFavoriteUseCase } from '@/domain/favorite/use-cases/ToggleFavorite';
import { GetFavoritesUseCase } from '@/domain/favorite/use-cases/GetFavorites';
import { IsFavoriteUseCase } from '@/domain/favorite/use-cases/IsFavorite';
import { SupabaseChatRepository } from '@/data/repositories/SupabaseChatRepository';
import { StartConversationUseCase } from '@/domain/chat/use-cases/StartConversation';
import { SendMessageUseCase } from '@/domain/chat/use-cases/SendMessage';
import { SupabasePurchaseRequestRepository } from '@/data/repositories/SupabasePurchaseRequestRepository';
import { CreatePurchaseRequestUseCase } from '@/domain/request/use-cases/CreatePurchaseRequest';
import { DecidePurchaseRequestUseCase } from '@/domain/request/use-cases/DecidePurchaseRequest';
import { GetSellerRevenueUseCase } from '@/domain/request/use-cases/GetSellerRevenue';
import { createLocalSyncRepository } from '@/data/local/LocalSyncRepository';
import { SupabaseMutationExecutor } from '@/data/sync/SupabaseMutationExecutor';
import { SyncPendingChangesUseCase } from '@/domain/sync/use-cases/SyncPendingChanges';
import { QueueMutationUseCase } from '@/domain/sync/use-cases/QueueMutation';
import { SupabaseAdminRepository } from '@/data/repositories/SupabaseAdminRepository';
import { ModerateListingUseCase } from '@/domain/admin/use-cases/ModerateListing';

class DIContainer {
  private _authRepository = new SupabaseAuthRepository();
  private _listingRepository = new SupabaseListingRepository();
  private _aiRepository = new SupabaseStreamingAIRepository();
  private _favoriteRepository = new SupabaseFavoriteRepository();
  private _chatRepository = new SupabaseChatRepository();
  private _purchaseRequestRepository = new SupabasePurchaseRequestRepository();
  private _adminRepository = new SupabaseAdminRepository();
  private _syncRepository = createLocalSyncRepository();
  private _syncUseCase = new SyncPendingChangesUseCase(this._syncRepository, new SupabaseMutationExecutor());

  get authRepository() {
    return this._authRepository;
  }

  get getCurrentUserUseCase() {
    return new GetCurrentUserUseCase(this.authRepository);
  }

  get signInUseCase() {
    return new SignInUseCase(this.authRepository);
  }

  get signUpUseCase() {
    return new SignUpUseCase(this.authRepository);
  }

  get resetPasswordUseCase() {
    return new ResetPasswordUseCase(this.authRepository);
  }

  get signOutUseCase() {
    return new SignOutUseCase(this.authRepository);
  }

  get listingRepository() {
    return this._listingRepository;
  }

  get searchListingsUseCase() {
    return new SearchListingsUseCase(this.listingRepository);
  }

  get getListingByIdUseCase() {
    return new GetListingByIdUseCase(this.listingRepository);
  }

  get getMyListingsUseCase() {
    return new GetMyListingsUseCase(this.listingRepository);
  }

  get listCategoriesUseCase() {
    return new ListCategoriesUseCase(this.listingRepository);
  }

  get createListingUseCase() {
    return new CreateListingUseCase(this.listingRepository);
  }

  get publishListingUseCase() {
    return new PublishListingUseCase(this.listingRepository);
  }

  get updateListingUseCase() {
    return new UpdateListingUseCase(this.listingRepository);
  }

  get uploadListingImageUseCase() {
    return new UploadListingImageUseCase(this.listingRepository);
  }

  get getListingImageUrlUseCase() {
    return new GetListingImageUrlUseCase(this.listingRepository);
  }

  get deleteUploadedImagesUseCase() {
    return new DeleteUploadedImagesUseCase(this.listingRepository);
  }

  get hideListingUseCase() {
    return new HideListingUseCase(this.listingRepository);
  }

  get markListingSoldUseCase() {
    return new MarkListingSoldUseCase(this.listingRepository);
  }

  get streamListingSuggestionUseCase() {
    return new StreamListingSuggestionUseCase(this._aiRepository);
  }

  get favoriteRepository() { return this._favoriteRepository; }
  get toggleFavoriteUseCase() { return new ToggleFavoriteUseCase(this.favoriteRepository); }
  get getFavoritesUseCase() { return new GetFavoritesUseCase(this.favoriteRepository); }
  get isFavoriteUseCase() { return new IsFavoriteUseCase(this.favoriteRepository); }
  get chatRepository() { return this._chatRepository; }
  get startConversationUseCase() { return new StartConversationUseCase(this.chatRepository); }
  get sendMessageUseCase() { return new SendMessageUseCase(this.chatRepository); }
  get purchaseRequestRepository() { return this._purchaseRequestRepository; }
  get createPurchaseRequestUseCase() { return new CreatePurchaseRequestUseCase(this.purchaseRequestRepository); }
  get decidePurchaseRequestUseCase() { return new DecidePurchaseRequestUseCase(this.purchaseRequestRepository); }
  get getSellerRevenueUseCase() { return new GetSellerRevenueUseCase(this.purchaseRequestRepository); }
  get syncRepository() { return this._syncRepository; }
  get syncPendingChangesUseCase() { return this._syncUseCase; }
  get queueMutationUseCase() { return new QueueMutationUseCase(this.syncRepository); }
  get adminRepository() { return this._adminRepository; }
  get moderateListingUseCase() { return new ModerateListingUseCase(this.adminRepository); }
}

export const di = new DIContainer();

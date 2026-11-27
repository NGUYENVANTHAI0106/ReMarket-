import { SupabaseAuthRepository } from '@/data/repositories/SupabaseAuthRepository';
import { GetCurrentUserUseCase } from '@/domain/auth/use-cases/GetCurrentUser';
import { SignInUseCase } from '@/domain/auth/use-cases/SignIn';
import { SignUpUseCase } from '@/domain/auth/use-cases/SignUp';
import { ResetPasswordUseCase } from '@/domain/auth/use-cases/ResetPassword';
import { SignOutUseCase } from '@/domain/auth/use-cases/SignOut';
import { SupabaseListingRepository } from '@/data/repositories/SupabaseListingRepository';
import { SearchListingsUseCase } from '@/domain/catalog/use-cases/SearchListings';
import { GetListingByIdUseCase } from '@/domain/catalog/use-cases/GetListingById';
import { CreateListingUseCase } from '@/domain/listing/use-cases/CreateListing';
import { SupabaseStreamingAIRepository } from '@/data/remote/edge-functions/SupabaseStreamingAIRepository';
import { StreamListingSuggestionUseCase } from '@/domain/ai/use-cases/StreamListingSuggestion';
import { SupabaseFavoriteRepository } from '@/data/repositories/SupabaseFavoriteRepository';
import { ToggleFavoriteUseCase } from '@/domain/favorite/use-cases/ToggleFavorite';
import { GetFavoritesUseCase } from '@/domain/favorite/use-cases/GetFavorites';
import { SupabaseChatRepository } from '@/data/repositories/SupabaseChatRepository';
import { StartConversationUseCase } from '@/domain/chat/use-cases/StartConversation';
import { SendMessageUseCase } from '@/domain/chat/use-cases/SendMessage';
import { SupabasePurchaseRequestRepository } from '@/data/repositories/SupabasePurchaseRequestRepository';
import { CreatePurchaseRequestUseCase } from '@/domain/request/use-cases/CreatePurchaseRequest';
import { DecidePurchaseRequestUseCase } from '@/domain/request/use-cases/DecidePurchaseRequest';
import { createLocalSyncRepository } from '@/data/local/LocalSyncRepository';
import { SupabaseMutationExecutor } from '@/data/sync/SupabaseMutationExecutor';
import { SyncPendingChangesUseCase } from '@/domain/sync/use-cases/SyncPendingChanges';
import { QueueMutationUseCase } from '@/domain/sync/use-cases/QueueMutation';

class DIContainer {
  private _authRepository = new SupabaseAuthRepository();
  private _listingRepository = new SupabaseListingRepository();
  private _aiRepository = new SupabaseStreamingAIRepository();
  private _favoriteRepository = new SupabaseFavoriteRepository();
  private _chatRepository = new SupabaseChatRepository();
  private _purchaseRequestRepository = new SupabasePurchaseRequestRepository();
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

  get createListingUseCase() {
    return new CreateListingUseCase(this.listingRepository);
  }

  get streamListingSuggestionUseCase() {
    return new StreamListingSuggestionUseCase(this._aiRepository);
  }

  get favoriteRepository() { return this._favoriteRepository; }
  get toggleFavoriteUseCase() { return new ToggleFavoriteUseCase(this.favoriteRepository); }
  get getFavoritesUseCase() { return new GetFavoritesUseCase(this.favoriteRepository); }
  get chatRepository() { return this._chatRepository; }
  get startConversationUseCase() { return new StartConversationUseCase(this.chatRepository); }
  get sendMessageUseCase() { return new SendMessageUseCase(this.chatRepository); }
  get purchaseRequestRepository() { return this._purchaseRequestRepository; }
  get createPurchaseRequestUseCase() { return new CreatePurchaseRequestUseCase(this.purchaseRequestRepository); }
  get decidePurchaseRequestUseCase() { return new DecidePurchaseRequestUseCase(this.purchaseRequestRepository); }
  get syncRepository() { return this._syncRepository; }
  get syncPendingChangesUseCase() { return this._syncUseCase; }
  get queueMutationUseCase() { return new QueueMutationUseCase(this.syncRepository); }
}

export const di = new DIContainer();

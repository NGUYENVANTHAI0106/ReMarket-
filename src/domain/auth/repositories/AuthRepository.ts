import { User } from '../entities/User';
import { SignUpResult } from '../entities/SignUpResult';

export interface AuthRepository {
  getCurrentUser(): Promise<User | null>;
  signIn(email: string, password: string): Promise<User>;
  signUp(email: string, password: string, displayName: string): Promise<SignUpResult>;
  resetPassword(email: string): Promise<void>;
  updateProfile(input: { displayName?: string; phone?: string; avatarPath?: string }): Promise<User>;
  uploadAvatar(image: { uri: string; mimeType?: string; fileName?: string; fileSize?: number }): Promise<string>;
  getAvatarUrl(path: string): Promise<string>;
  signOut(): Promise<void>;
  onAuthStateChange(listener: (user: User | null) => void): () => void;
}

import { supabase } from '@/core/config/supabase';
import { AuthRepository } from '@/domain/auth/repositories/AuthRepository';
import { User } from '@/domain/auth/entities/User';
import { SignUpResult } from '@/domain/auth/entities/SignUpResult';

const avatarBucket = 'remarket-avatars';
const maxAvatarBytes = 5 * 1024 * 1024;
const allowedAvatarTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

export class SupabaseAuthRepository implements AuthRepository {
  async getCurrentUser(): Promise<User | null> {
    const { data: { session }, error: authError } = await supabase.auth.getSession();
    if (authError) throw authError;
    const user = session?.user;
    if (!user) return null;
    return this.loadProfile(user.id, user.email || '');
  }

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.user) throw new Error('No user found');

    return this.loadProfile(data.user.id, data.user.email || '');
  }

  async signUp(email: string, password: string, displayName: string): Promise<SignUpResult> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName,
          role: 'user',
        },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error('SIGNUP_NO_USER');

    return {
      user: {
        id: data.user.id,
        email: data.user.email || email,
        displayName: data.user.user_metadata?.display_name || displayName,
        role: 'user',
      },
      requiresEmailConfirmation: !data.session,
    };
  }

  async resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  }

  async updateProfile(input: { displayName?: string; phone?: string; avatarPath?: string }): Promise<User> {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('UNAUTHENTICATED');

    const profileUpdate: Record<string, string> = {};
    if (input.displayName !== undefined) profileUpdate.display_name = input.displayName;
    if (input.phone !== undefined) profileUpdate.phone = input.phone;
    if (input.avatarPath !== undefined) profileUpdate.avatar_path = input.avatarPath;
    profileUpdate.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from('profiles')
      .update(profileUpdate)
      .eq('id', user.id);
    if (error) throw error;
    return this.loadProfile(user.id, user.email || '');
  }

  async uploadAvatar(image: { uri: string; mimeType?: string; fileName?: string; fileSize?: number }): Promise<string> {
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!user) throw new Error('UNAUTHENTICATED');
    if (!image.mimeType || !allowedAvatarTypes.has(image.mimeType)) throw new Error('UNSUPPORTED_IMAGE_TYPE');

    const response = await fetch(image.uri);
    if (!response.ok) throw new Error('IMAGE_READ_FAILED');
    const blob = await response.blob();
    if (blob.size > maxAvatarBytes || (image.fileSize !== undefined && image.fileSize > maxAvatarBytes)) {
      throw new Error('IMAGE_TOO_LARGE');
    }

    const extension = image.mimeType === 'image/jpeg' ? 'jpg' : image.mimeType.slice('image/'.length);
    const path = `${user.id}/${createAvatarId()}.${extension}`;
    const { error } = await supabase.storage.from(avatarBucket).upload(path, blob, {
      contentType: image.mimeType,
      upsert: false,
    });
    if (error) throw error;
    return path;
  }

  async getAvatarUrl(path: string): Promise<string> {
    const { data, error } = await supabase.storage.from(avatarBucket).createSignedUrl(path, 60 * 60);
    if (error) throw error;
    return data.signedUrl;
  }

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  onAuthStateChange(listener: (user: User | null) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session?.user) {
        listener(null);
        return;
      }
      listener(await this.loadProfile(session.user.id, session.user.email || '').catch(() => null));
    });
    return () => data.subscription.unsubscribe();
  }

  private async loadProfile(userId: string, email: string): Promise<User> {
    const [
      { data: profile, error: profileError },
      { data: roleRow, error: roleError },
      { data: phone, error: phoneError },
    ] = await Promise.all([
      supabase.from('profiles').select('display_name,avatar_path').eq('id', userId).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
      supabase.rpc('get_my_profile_phone'),
    ]);
    if (profileError) throw profileError;
    if (roleError) throw roleError;
    if (phoneError) throw phoneError;
    return {
      id: userId,
      email,
      displayName: profile?.display_name,
      avatarUrl: profile?.avatar_path,
      phone: phone ?? undefined,
      role: roleRow?.role === 'admin' ? 'admin' : 'user',
    };
  }
}

function createAvatarId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

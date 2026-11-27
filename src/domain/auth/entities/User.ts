export interface User {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  phone?: string;
  role: 'user' | 'admin';
}

export interface AuthSession {
  user: User;
  accessToken: string;
}

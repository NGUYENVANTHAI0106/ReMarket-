import { User } from './User';

export interface SignUpResult {
  user: User;
  requiresEmailConfirmation: boolean;
}

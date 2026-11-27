import { AuthRepository } from '../repositories/AuthRepository';
import { User } from '../entities/User';

export class SignInUseCase {
  constructor(private authRepository: AuthRepository) {}

  async execute(email: string, password: string): Promise<User> {
    if (!email.trim() || !email.includes('@') || !password) {
      throw new Error('VALIDATION_ERROR');
    }
    return this.authRepository.signIn(email, password);
  }
}

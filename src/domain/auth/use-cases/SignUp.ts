import { AuthRepository } from '../repositories/AuthRepository';
import { SignUpResult } from '../entities/SignUpResult';

export class SignUpUseCase {
  constructor(private authRepository: AuthRepository) {}

  async execute(email: string, password: string, displayName: string): Promise<SignUpResult> {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 8 || !displayName.trim()) {
      throw new Error('VALIDATION_ERROR');
    }
    return this.authRepository.signUp(email.trim(), password, displayName.trim());
  }
}

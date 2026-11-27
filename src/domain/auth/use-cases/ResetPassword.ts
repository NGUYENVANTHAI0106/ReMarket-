import { AuthRepository } from '../repositories/AuthRepository';

export class ResetPasswordUseCase {
  constructor(private readonly repository: AuthRepository) {}

  async execute(email: string): Promise<void> {
    if (!email.trim() || !email.includes('@')) {
      throw new Error('VALIDATION_ERROR');
    }
    await this.repository.resetPassword(email.trim());
  }
}

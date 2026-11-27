import { AuthRepository } from '../repositories/AuthRepository';

export class SignOutUseCase {
  constructor(private readonly repository: AuthRepository) {}

  execute(): Promise<void> {
    return this.repository.signOut();
  }
}

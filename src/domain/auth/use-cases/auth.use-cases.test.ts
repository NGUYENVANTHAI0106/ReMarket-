import { describe, expect, it, vi } from 'vitest';
import { SignInUseCase } from './SignIn';
import { SignUpUseCase } from './SignUp';
import { ResetPasswordUseCase } from './ResetPassword';
import { AuthRepository } from '../repositories/AuthRepository';

function repositoryMock(): AuthRepository {
  return {
    getCurrentUser: vi.fn(),
    signIn: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', role: 'user' }),
    signUp: vi.fn().mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com', role: 'user' },
      requiresEmailConfirmation: false,
    }),
    resetPassword: vi.fn().mockResolvedValue(undefined),
    updateProfile: vi.fn(),
    uploadAvatar: vi.fn(),
    getAvatarUrl: vi.fn(),
    signOut: vi.fn(),
    onAuthStateChange: vi.fn(() => () => {}),
  };
}

describe('auth use cases', () => {
  it('rejects invalid sign-in input', async () => {
    const repository = repositoryMock();
    await expect(new SignInUseCase(repository).execute('', 'x')).rejects.toThrow('VALIDATION_ERROR');
  });

  it('signs in with valid credentials', async () => {
    const repository = repositoryMock();
    await expect(new SignInUseCase(repository).execute('a@b.com', 'secret1')).resolves.toMatchObject({ id: 'u1' });
  });

  it('rejects weak passwords on sign-up', async () => {
    const repository = repositoryMock();
    await expect(new SignUpUseCase(repository).execute('a@b.com', '123', 'A')).rejects.toThrow('VALIDATION_ERROR');
  });

  it('returns email-confirmation state without requiring a session', async () => {
    const repository = repositoryMock();
    vi.mocked(repository.signUp).mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com', role: 'user' },
      requiresEmailConfirmation: true,
    });
    const result = await new SignUpUseCase(repository).execute('a@b.com', 'secret123', 'A');
    expect(result.requiresEmailConfirmation).toBe(true);
    expect(result.user.email).toBe('a@b.com');
  });

  it('validates reset-password email', async () => {
    const repository = repositoryMock();
    await expect(new ResetPasswordUseCase(repository).execute('invalid')).rejects.toThrow('VALIDATION_ERROR');
  });
});

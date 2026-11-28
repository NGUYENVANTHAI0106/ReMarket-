import { useState, useEffect, createContext, useContext } from 'react';
import { User } from '@/domain/auth/entities/User';
import { di } from '@/core/di/container';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {},
  refreshUser: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    setUser(await di.getCurrentUserUseCase.execute());
  };

  useEffect(() => {
    di.getCurrentUserUseCase.execute().then(setUser).finally(() => setLoading(false));

    const unsubscribe = di.authRepository.onAuthStateChange((nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;
    const sync = () => {
      di.syncPendingChangesUseCase.execute(user.id).catch(() => undefined);
    };
    sync();
    const interval = setInterval(sync, 30_000);
    return () => clearInterval(interval);
  }, [user]);

  const signOut = async () => {
    if (user) await di.syncRepository.clearForUser(user.id);
    await di.authRepository.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, loading, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

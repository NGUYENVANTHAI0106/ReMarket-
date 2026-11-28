import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';

interface AppearanceContextValue {
  preference: ThemePreference;
  loading: boolean;
  loadError: string;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

const AppearanceContext = createContext<AppearanceContextValue>({
  preference: 'system',
  loading: true,
  loadError: '',
  setPreference: async () => {},
});

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const [preference, setCurrentPreference] = useState<ThemePreference>('system');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('remarket-theme')
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') setCurrentPreference(saved);
      })
      .catch((caught) => setLoadError(caught instanceof Error ? caught.message : 'Không thể tải cài đặt giao diện'))
      .finally(() => setLoading(false));
  }, []);

  const setPreference = async (value: ThemePreference) => {
    await AsyncStorage.setItem('remarket-theme', value);
    setCurrentPreference(value);
    setLoadError('');
  };
  const value = useMemo(() => ({ preference, loading, loadError, setPreference }), [preference, loading, loadError]);

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
}

export const useAppearance = () => useContext(AppearanceContext);

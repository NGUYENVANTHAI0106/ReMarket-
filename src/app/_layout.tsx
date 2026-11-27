import { Stack } from 'expo-router';
import { PaperProvider, MD3LightTheme, MD3DarkTheme, adaptNavigationTheme } from 'react-native-paper';
import { ThemeProvider, DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from '@/presentation/hooks/useAuth';

const { LightTheme, DarkTheme } = adaptNavigationTheme({
  reactNavigationLight: NavigationDefaultTheme,
  reactNavigationDark: NavigationDarkTheme,
});

export default function RootLayout() {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<'system' | 'light' | 'dark'>('system');
  useEffect(() => {
    AsyncStorage.getItem('remarket-theme').then((saved) => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') setPreference(saved);
    });
  }, []);
  const resolvedDark = preference === 'dark' || (preference === 'system' && systemScheme === 'dark');
  const theme = resolvedDark ? MD3DarkTheme : MD3LightTheme;
  const navigationTheme = resolvedDark ? DarkTheme : LightTheme;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <PaperProvider theme={theme}>
          <ThemeProvider value={navigationTheme}>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="auth/sign-in" options={{ presentation: 'modal' }} />
              <Stack.Screen name="auth/sign-up" options={{ presentation: 'modal' }} />
              <Stack.Screen name="auth/forgot-password" options={{ presentation: 'modal' }} />
            </Stack>
          </ThemeProvider>
        </PaperProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

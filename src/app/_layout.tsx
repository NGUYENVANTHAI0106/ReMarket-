import { DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationDefaultTheme, Stack } from 'expo-router';
import { ThemeProvider, type Theme as NavigationTheme } from 'expo-router/react-navigation';
import { PaperProvider, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { useColorScheme } from 'react-native';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from '@/presentation/hooks/useAuth';
import { AppearanceProvider, useAppearance } from '@/presentation/hooks/useAppearance';
import { PersistentBottomBar } from '@/presentation/components/PersistentBottomBar';

const LightTheme: NavigationTheme = {
  ...NavigationDefaultTheme,
  colors: {
    ...NavigationDefaultTheme.colors,
    primary: MD3LightTheme.colors.primary,
    background: MD3LightTheme.colors.background,
    card: MD3LightTheme.colors.surface,
    text: MD3LightTheme.colors.onSurface,
    border: MD3LightTheme.colors.outline,
    notification: MD3LightTheme.colors.error,
  },
};

const ReMarketLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#4F46E5',
    onPrimary: '#FFFFFF',
    primaryContainer: '#E2E7FF',
    onPrimaryContainer: '#3525CD',
    secondary: '#006C49',
    secondaryContainer: '#D1FAE5',
    onSecondaryContainer: '#005236',
    onSecondary: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceVariant: '#EEF2F7',
    background: '#F8FAFC',
    onBackground: '#0F172A',
    onSurface: '#0F172A',
    onSurfaceVariant: '#64748B',
    outline: '#CBD5E1',
    outlineVariant: '#E2E8F0',
  },
};

const ReMarketDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#A6A1FF',
    onPrimary: '#1E1B5C',
    primaryContainer: '#3525CD',
    onPrimaryContainer: '#E2E7FF',
    secondary: '#6CF8BB',
    secondaryContainer: '#144334',
    onSecondaryContainer: '#A7F3D0',
    onSecondary: '#003824',
    surface: '#111827',
    surfaceVariant: '#1F2937',
    background: '#0B1120',
    onBackground: '#F8FAFC',
    onSurface: '#F8FAFC',
    onSurfaceVariant: '#CBD5E1',
    outline: '#475569',
    outlineVariant: '#334155',
  },
};

const DarkTheme: NavigationTheme = {
  ...NavigationDarkTheme,
  colors: {
    ...NavigationDarkTheme.colors,
    primary: MD3DarkTheme.colors.primary,
    background: MD3DarkTheme.colors.background,
    card: MD3DarkTheme.colors.surface,
    text: MD3DarkTheme.colors.onSurface,
    border: MD3DarkTheme.colors.outline,
    notification: MD3DarkTheme.colors.error,
  },
};

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AppearanceProvider>
        <AuthProvider>
          <ThemedApp />
        </AuthProvider>
      </AppearanceProvider>
    </GestureHandlerRootView>
  );
}

function ThemedApp() {
  const systemScheme = useColorScheme();
  const { preference } = useAppearance();
  const resolvedDark = preference === 'dark' || (preference === 'system' && systemScheme === 'dark');
  const theme = resolvedDark ? ReMarketDarkTheme : ReMarketLightTheme;
  const navigationBase = resolvedDark ? DarkTheme : LightTheme;
  const navigationTheme: NavigationTheme = {
    ...navigationBase,
    colors: {
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.onSurface,
      border: theme.colors.outlineVariant,
      notification: theme.colors.error,
    },
  };

  return (
    <PaperProvider theme={theme}>
      <ThemeProvider value={navigationTheme}>
        <View style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="auth/sign-in" options={{ presentation: 'modal' }} />
            <Stack.Screen name="auth/sign-up" options={{ presentation: 'modal' }} />
            <Stack.Screen name="auth/forgot-password" options={{ presentation: 'modal' }} />
          </Stack>
          <PersistentBottomBar />
        </View>
      </ThemeProvider>
    </PaperProvider>
  );
}

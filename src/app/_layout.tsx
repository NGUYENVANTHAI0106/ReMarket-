import { Stack } from 'expo-router';
import { PaperProvider, MD3LightTheme, MD3DarkTheme, adaptNavigationTheme } from 'react-native-paper';
import { ThemeProvider, DarkTheme as NavigationDarkTheme, DefaultTheme as NavigationDefaultTheme } from '@react-navigation/native';
import { useColorScheme } from 'react-native';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from '@/presentation/hooks/useAuth';
import { AppearanceProvider, useAppearance } from '@/presentation/hooks/useAppearance';
import { PersistentBottomBar } from '@/presentation/components/PersistentBottomBar';

const { LightTheme, DarkTheme } = adaptNavigationTheme({
  reactNavigationLight: NavigationDefaultTheme,
  reactNavigationDark: NavigationDarkTheme,
});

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
  const theme = resolvedDark ? MD3DarkTheme : MD3LightTheme;
  const navigationTheme = resolvedDark ? DarkTheme : LightTheme;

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

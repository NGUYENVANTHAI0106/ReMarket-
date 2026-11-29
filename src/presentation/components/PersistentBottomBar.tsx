import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Heart, Home, MessageSquare, PlusCircle, User } from 'lucide-react-native';
import { Text, useTheme } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const tabs = [
  { label: 'Trang chủ', route: '/home', icon: Home },
  { label: 'Mục yêu thích', route: '/favorites', icon: Heart },
  { label: 'Bán', route: '/sell', icon: PlusCircle },
  { label: 'Tin nhắn', route: '/messages', icon: MessageSquare },
  { label: 'Hồ sơ', route: '/profile', icon: User },
] as const;

export function PersistentBottomBar() {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  if (pathname.startsWith('/auth/') || width >= 1024) return null;

  const activeTab = pathname === '/' || pathname === '/home'
    ? '/home'
    : pathname.startsWith('/favorites')
      ? '/favorites'
      : pathname.startsWith('/sell')
        ? '/sell'
        : pathname.startsWith('/messages') || pathname.startsWith('/chat')
          ? '/messages'
          : pathname.startsWith('/profile') || pathname.startsWith('/my-listings') || pathname.startsWith('/settings')
            ? '/profile'
            : null;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
          paddingBottom: Math.max(insets.bottom, 6),
        },
      ]}
    >
      {tabs.map((tab) => {
        const selected = activeTab === tab.route;
        const Icon = tab.icon;
        const color = selected ? theme.colors.primary : theme.colors.onSurfaceVariant;
        return (
          <Pressable
            key={tab.route}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected }}
            onPress={() => router.navigate(tab.route)}
            style={({ pressed }) => [styles.tab, pressed && styles.pressed]}
          >
            <Icon color={color} size={22} />
            <Text
              numberOfLines={1}
              variant="labelSmall"
              style={{ color, fontWeight: selected ? '700' : '500' }}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignSelf: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    maxWidth: 1120,
    paddingHorizontal: 8,
    paddingTop: 6,
    width: '100%',
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    gap: 3,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 2,
  },
  pressed: { opacity: 0.65 },
});

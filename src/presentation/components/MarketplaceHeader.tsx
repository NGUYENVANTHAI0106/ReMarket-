import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Avatar, Button, Searchbar, Text, useTheme } from 'react-native-paper';
import { usePathname, useRouter } from 'expo-router';
import { Store } from 'lucide-react-native';
import { useAuth } from '@/presentation/hooks/useAuth';

type Props = {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  onSearchSubmit?: () => void;
};

const links = [
  { label: 'Khám phá', path: '/home' },
  { label: 'Yêu thích', path: '/favorites' },
  { label: 'Tin đăng của tôi', path: '/my-listings' },
  { label: 'Đơn mua', path: '/requests' },
  { label: 'Tin nhắn', path: '/messages' },
] as const;

export function MarketplaceHeader({ searchValue = '', onSearchChange, onSearchSubmit }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { user } = useAuth();
  const [globalSearch, setGlobalSearch] = useState('');
  const desktop = width >= 1024;
  const inlineSearch = desktop && width >= 1250;
  const submitSearch = onSearchSubmit ?? (() => router.navigate({ pathname: '/home', params: { q: globalSearch.trim() } }));
  const search = (
    <Searchbar
      accessibilityLabel="Tìm đồ cũ"
      placeholder="Tìm đồ cũ…"
      value={onSearchChange ? searchValue : globalSearch}
      onChangeText={onSearchChange ?? setGlobalSearch}
      onSubmitEditing={submitSearch}
      onIconPress={submitSearch}
      style={[styles.search, { backgroundColor: colors.surfaceVariant }]}
      inputStyle={styles.searchInput}
    />
  );

  return (
    <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.outlineVariant }]}>
      <View style={[styles.inner, desktop && styles.desktop]}>
        <Pressable accessibilityRole="link" accessibilityLabel="ReMarket, trang chủ" onPress={() => router.navigate('/home')} style={styles.brand}>
          <View style={[styles.logo, { backgroundColor: colors.primary }]}>
            <Store color={colors.onPrimary} size={20} />
          </View>
          <Text variant="titleLarge" style={[styles.brandName, { color: colors.primary }]}>ReMarket</Text>
        </Pressable>
        {desktop && (
          <View style={[styles.nav, { backgroundColor: colors.background }]}>
            {links.map(({ label, path }) => {
              const selected = pathname === path || (path === '/home' && pathname === '/') || (path === '/messages' && pathname.startsWith('/chat/'));
              return (
                <Pressable key={path} accessibilityRole="link" accessibilityState={{ selected }} onPress={() => router.navigate(path)}
                  style={({ pressed, hovered }) => [styles.link, selected && { backgroundColor: colors.primaryContainer }, (hovered || pressed) && { opacity: 0.78 }]}>
                  <Text variant="labelLarge" style={{ color: selected ? colors.onPrimaryContainer : colors.onSurface }}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {inlineSearch && search}
        {desktop && <Button mode="contained" icon="plus" onPress={() => router.navigate('/sell')} style={styles.action} contentStyle={styles.actionContent}>Đăng tin</Button>}
        {user ? (
          <Pressable accessibilityRole="link" accessibilityLabel="Hồ sơ" style={styles.account} onPress={() => router.navigate('/profile')}>
            <Avatar.Text size={36} label={(user.displayName || user.email).slice(0, 1).toUpperCase()} />
          </Pressable>
        ) : (
          <Button mode="text" onPress={() => router.navigate('/auth/sign-in')} contentStyle={styles.actionContent}>Đăng nhập</Button>
        )}
      </View>
      {!inlineSearch && onSearchChange && <View style={styles.searchRow}>{search}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { borderBottomWidth: 1, width: '100%', zIndex: 20 },
  inner: { alignItems: 'center', alignSelf: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 12, maxWidth: 1440, paddingHorizontal: 16, paddingVertical: 8, width: '100%' },
  desktop: { minHeight: 68, paddingHorizontal: 32 },
  brand: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 44 },
  logo: { alignItems: 'center', borderRadius: 9, height: 36, justifyContent: 'center', width: 36 },
  brandName: { fontWeight: '800', letterSpacing: -0.7 },
  nav: { flexDirection: 'row', gap: 2, padding: 4, borderRadius: 12 },
  link: { borderRadius: 8, minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  action: { borderRadius: 8 },
  actionContent: { minHeight: 44 },
  account: { alignItems: 'center', justifyContent: 'center', height: 44, width: 44 },
  searchRow: { paddingHorizontal: 16, paddingBottom: 12 },
  search: { flexGrow: 1, flexShrink: 1, minWidth: 120, borderRadius: 8, height: 44 },
  searchInput: { minHeight: 44, paddingVertical: 0, fontSize: 14 },
});

import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActivityIndicator, Text, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';
import { ListingCard } from '@/presentation/components/ListingCard';

export default function FavoritesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const columns = width >= 1024 ? 4 : width >= 768 ? 3 : 2;
  const cardWidth = (Math.min(width, 1440) - 32 - (columns - 1) * 16 - 16) / columns;

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/auth/sign-in');
      setLoading(false);
      return;
    }
    di.getFavoritesUseCase.execute()
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải yêu thích'))
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  return (
    <View style={styles.screen}>
      <MarketplaceHeader />
      <View style={styles.container}>
        <Title style={styles.title}>Mục yêu thích của tôi</Title>
        <Text style={styles.subtitle}>{items.length} sản phẩm đã lưu</Text>
        {loading ? <ActivityIndicator /> : null}
        {error ? <Text>{error}</Text> : null}
        {!loading && !error && items.length === 0 ? <Text>Chưa có tin yêu thích</Text> : null}
        <FlatList
          key={`favorites-${columns}`}
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? styles.row : undefined}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={[styles.gridItem, { width: cardWidth }]}>
              <ListingCard listing={item} favorite onToggleFavorite={async () => {
                const saved = await di.toggleFavoriteUseCase.execute(item.id);
                if (!saved) setItems((previous) => previous.filter(({ id }) => id !== item.id));
              }} onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.id } })} />
            </View>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  container: { alignSelf: 'center', flex: 1, maxWidth: 1440, padding: 16, width: '100%' },
  list: { gap: 16, paddingVertical: 12 },
  row: { gap: 16 },
  gridItem: { flexShrink: 1, minWidth: 0 },
  title: { fontWeight: '800', marginTop: 8 },
  subtitle: { color: '#64748B', marginBottom: 4 },
});

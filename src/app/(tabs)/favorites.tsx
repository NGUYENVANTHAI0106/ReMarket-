import { useEffect, useState } from 'react';
import { FlatList, Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActivityIndicator, Card, Text, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { useAuth } from '@/presentation/hooks/useAuth';

export default function FavoritesScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const columns = width >= 1024 ? 3 : width >= 640 ? 2 : 1;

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
      <View style={styles.container}>
        <Title>Yêu thích</Title>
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
            <View style={styles.gridItem}>
              <FavoriteListingCard
                listing={item}
                onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.id } })}
              />
            </View>
          )}
        />
      </View>
    </View>
  );
}

function FavoriteListingCard({ listing, onPress }: { listing: Listing; onPress: () => void }) {
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    let active = true;
    const imagePath = listing.images[0];
    if (!imagePath) {
      setImageUrl('');
      setImageError(false);
      return () => { active = false; };
    }
    setImageError(false);
    di.getListingImageUrlUseCase.execute(imagePath)
      .then((url) => { if (active) setImageUrl(url); })
      .catch(() => { if (active) setImageError(true); });
    return () => { active = false; };
  }, [listing.images]);

  return (
    <Card onPress={onPress} style={styles.card}>
      {imageUrl ? (
        <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text>{imageError ? 'Không tải được ảnh' : 'Chưa có ảnh'}</Text>
        </View>
      )}
      <Card.Title title={listing.title} subtitle={`${listing.price.toLocaleString('vi-VN')} đ · ${listing.city}`} />
      <Card.Content><Text numberOfLines={2}>{listing.description}</Text></Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, width: '100%' },
  container: { alignSelf: 'center', flex: 1, maxWidth: 1120, padding: 16, width: '100%' },
  list: { gap: 16, paddingVertical: 12 },
  row: { gap: 16 },
  gridItem: { flex: 1, minWidth: 0 },
  card: { flex: 1, overflow: 'hidden' },
  image: { aspectRatio: 4 / 3, borderRadius: 12, width: '100%' },
  imagePlaceholder: { alignItems: 'center', backgroundColor: '#e8eaf0', justifyContent: 'center' },
});

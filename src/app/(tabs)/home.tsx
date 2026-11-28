import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Searchbar, Text, Title, useTheme } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';

export default function HomeScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [keyword, setKeyword] = useState('');
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await di.searchListingsUseCase.execute({ keyword, page: 1, pageSize: 20, sort: 'newest' });
      setItems(result.items);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải tin');
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => { void load(); }, [load]);

  return (
    <View style={styles.container}>
      <Title>ReMarket</Title>
      <Searchbar value={keyword} onChangeText={setKeyword} onSubmitEditing={load} placeholder="Tìm kiếm sản phẩm, danh mục..." />
      {loading ? <ActivityIndicator style={styles.status} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!loading && !error && items.length === 0 ? <Text>Chưa có tin đang bán</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xem chi tiết ${item.title}`}
            onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.id } })}
          >
            <Card mode="elevated" style={styles.card}>
              <View style={styles.cardRow}>
                <ListingThumbnail listing={item} />
                <View style={styles.cardBody}>
                  <Text variant="titleMedium" numberOfLines={2}>{item.title}</Text>
                  <Text variant="titleLarge" style={[styles.price, { color: theme.colors.primary }]}>
                    {item.price.toLocaleString('vi-VN')} ₫
                  </Text>
                  <Text variant="bodySmall">{conditionLabel(item.condition)} · {item.city}</Text>
                  <Text variant="bodySmall" numberOfLines={2}>{item.description}</Text>
                </View>
              </View>
            </Card>
          </Pressable>
        )}
      />
    </View>
  );
}

function ListingThumbnail({ listing }: { listing: Listing }) {
  const [uri, setUri] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const path = listing.images[0];
    setUri('');
    setFailed(false);
    if (!path) {
      setFailed(true);
      return () => { active = false; };
    }
    di.getListingImageUrlUseCase.execute(path)
      .then((url) => { if (active) setUri(url); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [listing.images]);

  return (
    <View style={styles.thumbnail}>
      {uri && !failed ? <Image source={{ uri }} style={styles.thumbnailImage} resizeMode="cover" onError={() => setFailed(true)} /> : (
        <Text variant="labelSmall" style={styles.placeholder}>Chưa có ảnh</Text>
      )}
    </View>
  );
}

function conditionLabel(condition: Listing['condition']): string {
  const labels: Record<Listing['condition'], string> = {
    new: 'Mới',
    like_new: 'Như mới',
    good: 'Tốt',
    fair: 'Khá',
    poor: 'Đã qua sử dụng',
  };
  return labels[condition];
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  list: { gap: 12, paddingVertical: 12 },
  card: { overflow: 'hidden' },
  cardRow: { flexDirection: 'row', minHeight: 128 },
  cardBody: { flex: 1, gap: 4, justifyContent: 'center', padding: 12 },
  price: { fontWeight: '700' },
  thumbnail: { alignItems: 'center', backgroundColor: '#e8eaf0', justifyContent: 'center', minHeight: 128, width: 128 },
  thumbnailImage: { height: '100%', width: '100%' },
  placeholder: { color: '#61646b' },
  status: { marginVertical: 16 },
  error: { color: 'red', marginVertical: 12 },
});

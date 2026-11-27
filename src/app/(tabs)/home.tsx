import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Searchbar, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';

export default function HomeScreen() {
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
      <Searchbar value={keyword} onChangeText={setKeyword} onSubmitEditing={load} placeholder="Tìm đồ cũ" />
      {loading ? <ActivityIndicator style={styles.status} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!loading && !error && items.length === 0 ? <Text>Chưa có tin đang bán</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card>
            <Card.Title title={item.title} subtitle={`${item.price.toLocaleString('vi-VN')} đ · ${item.city}`} />
            <Card.Content><Text numberOfLines={2}>{item.description}</Text></Card.Content>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  list: { gap: 12, paddingVertical: 12 },
  status: { marginVertical: 16 },
  error: { color: 'red', marginVertical: 12 },
});

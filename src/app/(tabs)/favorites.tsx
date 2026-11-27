import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';

export default function FavoritesScreen() {
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    di.getFavoritesUseCase.execute()
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải yêu thích'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <View style={styles.container}>
      <Title>Yêu thích</Title>
      {loading ? <ActivityIndicator /> : null}
      {error ? <Text>{error}</Text> : null}
      {!loading && !error && items.length === 0 ? <Text>Chưa có tin yêu thích</Text> : null}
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
});

import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Card, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';

export default function AdminScreen() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    di.searchListingsUseCase.execute({ page: 1, pageSize: 50, sort: 'newest' })
      .then((result) => setListings(result.items))
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Không có quyền quản trị'));
  }, []);

  return (
    <View style={styles.container}>
      <Title>Quản trị</Title>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card>
            <Card.Title title={item.title} subtitle={item.status} />
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  error: { color: 'red' },
});

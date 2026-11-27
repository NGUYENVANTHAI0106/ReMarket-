import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Button, Card, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { PurchaseRequest } from '@/domain/request/entities/PurchaseRequest';

export default function RequestsScreen() {
  const [items, setItems] = useState<PurchaseRequest[]>([]);
  const [error, setError] = useState('');

  const load = () => {
    di.purchaseRequestRepository.listForSeller()
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải yêu cầu'));
  };

  useEffect(load, []);

  const decide = async (id: string, action: 'accept' | 'reject' | 'complete') => {
    try {
      if (action === 'accept') await di.decidePurchaseRequestUseCase.accept(id);
      if (action === 'reject') await di.decidePurchaseRequestUseCase.reject(id);
      if (action === 'complete') await di.decidePurchaseRequestUseCase.complete(id);
      load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể cập nhật yêu cầu');
    }
  };

  return (
    <View style={styles.container}>
      <Title>Yêu cầu mua</Title>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {items.length === 0 ? <Text>Chưa có yêu cầu mua</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card>
            <Card.Title title={`Yêu cầu ${item.id.slice(0, 8)}`} subtitle={item.status} />
            <Card.Actions>
              {item.status === 'pending' ? (
                <>
                  <Button onPress={() => decide(item.id, 'reject')}>Từ chối</Button>
                  <Button mode="contained" onPress={() => decide(item.id, 'accept')}>Chấp nhận</Button>
                </>
              ) : null}
              {item.status === 'accepted' ? <Button onPress={() => decide(item.id, 'complete')}>Xác nhận hoàn tất</Button> : null}
            </Card.Actions>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  list: { gap: 12, paddingVertical: 12 },
  error: { color: 'red' },
});

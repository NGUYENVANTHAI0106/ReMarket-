import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Button, Card, HelperText, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { PurchaseRequest } from '@/domain/request/entities/PurchaseRequest';
import { useAuth } from '@/presentation/hooks/useAuth';

export default function RequestsScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<PurchaseRequest[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setError('');
    setLoading(true);
    try {
      const [asBuyer, asSeller] = await Promise.all([
        di.purchaseRequestRepository.listForBuyer(),
        di.purchaseRequestRepository.listForSeller(),
      ]);
      setItems([...asBuyer, ...asSeller].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể tải yêu cầu mua');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/auth/sign-in');
      setLoading(false);
      return;
    }
    void load();
  }, [authLoading, user, router, load]);

  const decide = async (id: string, action: 'accept' | 'reject' | 'cancel' | 'complete') => {
    setSavingId(id);
    setError('');
    try {
      if (action === 'accept') await di.decidePurchaseRequestUseCase.accept(id);
      if (action === 'reject') await di.decidePurchaseRequestUseCase.reject(id);
      if (action === 'cancel') await di.decidePurchaseRequestUseCase.cancel(id);
      if (action === 'complete') await di.decidePurchaseRequestUseCase.complete(id);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể cập nhật yêu cầu');
    } finally {
      setSavingId('');
    }
  };

  return (
    <View style={styles.container}>
      <Title>Đơn mua & yêu cầu mua hàng</Title>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {loading ? <ActivityIndicator /> : null}
      {!loading && !error && items.length === 0 ? <Text>Chưa có yêu cầu mua</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isBuyer = item.buyerId === user?.id;
          return (
            <Card>
              <Card.Title
                title={`Yêu cầu ${item.id.slice(0, 8)}`}
                subtitle={`${isBuyer ? 'Bạn là người mua' : 'Bạn là người bán'} · ${item.status}`}
              />
              <Card.Actions>
                {!isBuyer && item.status === 'pending' ? (
                  <>
                    <Button disabled={savingId === item.id} onPress={() => decide(item.id, 'reject')}>Từ chối</Button>
                    <Button mode="contained" loading={savingId === item.id} disabled={Boolean(savingId)} onPress={() => decide(item.id, 'accept')}>Xác nhận bán</Button>
                  </>
                ) : null}
                {isBuyer && item.status === 'pending' ? (
                  <Button disabled={Boolean(savingId)} onPress={() => decide(item.id, 'cancel')}>Hủy yêu cầu</Button>
                ) : null}
                {isBuyer && item.status === 'accepted' ? (
                  <Button mode="contained" loading={savingId === item.id} disabled={Boolean(savingId)} onPress={() => decide(item.id, 'complete')}>Xác nhận đã nhận hàng</Button>
                ) : null}
              </Card.Actions>
            </Card>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  list: { gap: 12, paddingVertical: 12 },
});

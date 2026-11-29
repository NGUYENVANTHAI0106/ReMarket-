import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Button, Card, HelperText, SegmentedButtons, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { PurchaseRequest } from '@/domain/request/entities/PurchaseRequest';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

const statusLabels: Record<PurchaseRequest['status'], string> = {
  pending: 'Chờ phản hồi',
  accepted: 'Đã chấp nhận',
  rejected: 'Đã từ chối',
  completed: 'Đã hoàn tất',
  cancelled: 'Đã hủy',
};

export default function RequestsScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<PurchaseRequest[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [direction, setDirection] = useState('buyer');
  const visibleItems = items.filter((item) => direction === 'buyer' ? item.buyerId === user?.id : item.sellerId === user?.id);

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
    <View style={styles.screen}>
      <MarketplaceHeader />
      <View style={styles.container}>
      <Title>Đơn mua & yêu cầu mua hàng</Title>
      <SegmentedButtons value={direction} onValueChange={setDirection} buttons={[
        { value: 'buyer', label: 'Đơn mua của tôi' },
        { value: 'seller', label: 'Yêu cầu nhận được' },
      ]} />
      {error ? <><HelperText type="error">{error}</HelperText><Button onPress={load}>Thử lại</Button></> : null}
      {loading ? <ActivityIndicator /> : null}
      {!loading && !error && visibleItems.length === 0 ? <Text>{direction === 'buyer' ? 'Bạn chưa gửi yêu cầu mua nào.' : 'Bạn chưa nhận được yêu cầu mua nào.'}</Text> : null}
      <FlatList
        data={visibleItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const isBuyer = item.buyerId === user?.id;
          return (
            <Card mode="outlined">
              <Card.Title
                title={`Yêu cầu ${item.id.slice(0, 8)}`}
                subtitle={`${isBuyer ? 'Bạn là người mua' : 'Bạn là người bán'} · ${statusLabels[item.status]}`}
              />
              <Card.Actions>
                {!isBuyer && item.status === 'pending' && (
                  <Button mode="text" disabled={Boolean(savingId)} onPress={() => decide(item.id, 'reject')}>Từ chối</Button>
                )}
                {!isBuyer && item.status === 'pending' && (
                  <Button mode="contained" loading={savingId === item.id} disabled={Boolean(savingId)} onPress={() => decide(item.id, 'accept')}>Xác nhận bán</Button>
                )}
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignSelf: 'center', flex: 1, gap: 12, maxWidth: 1120, padding: 16, width: '100%' },
  list: { gap: 12, paddingVertical: 12 },
});

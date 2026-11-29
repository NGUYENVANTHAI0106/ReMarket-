import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Button, Card, Dialog, HelperText, Portal, Text, Title } from 'react-native-paper';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { ListingModerationAction } from '@/domain/admin/repositories/AdminRepository';
import { useAuth } from '@/presentation/hooks/useAuth';
import { ListingThumbnail } from '@/presentation/components/ListingThumbnail';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

const actionLabels: Record<ListingModerationAction, string> = {
  approve: 'Duyệt tin',
  reject: 'Từ chối',
  hide: 'Ẩn tin',
  publish: 'Hiện tin',
  delete: 'Xóa tin',
};

const statusLabels: Record<Listing['status'], string> = {
  draft: 'Bản nháp',
  pending: 'Chờ duyệt',
  published: 'Đang hiển thị',
  hidden: 'Đã ẩn',
  sold: 'Đã bán',
};

function pendingFirst(listings: Listing[]): Listing[] {
  return [...listings].sort((left, right) => Number(right.status === 'pending') - Number(left.status === 'pending'));
}

export default function AdminScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<{ listing: Listing; action: ListingModerationAction } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/auth/sign-in');
      setLoading(false);
      return;
    }
    if (user.role !== 'admin') {
      router.replace('/(tabs)/home');
      setLoading(false);
      return;
    }
    let active = true;
    di.adminRepository.listListings()
      .then((result) => { if (active) setListings(pendingFirst(result)); })
      .catch((caught) => { if (active) setError(caught instanceof Error ? caught.message : 'Không thể tải tin đăng'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [authLoading, user, router]);

  const moderate = async () => {
    if (!selected) return;
    setSaving(true);
    setError('');
    try {
      const updated = await di.moderateListingUseCase.execute(selected.listing.id, selected.action);
      setListings((current) => pendingFirst(current.map((item) => item.id === updated.id ? updated : item)));
      setSelected(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể kiểm duyệt tin');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return <View style={styles.center}><ActivityIndicator /></View>;
  }
  if (user?.role !== 'admin') return null;

  return (
    <View style={styles.screen}>
      <MarketplaceHeader />
      <View style={styles.container}>
      <Title>Bảng điều khiển Quản trị</Title>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text>Chưa có tin đăng.</Text>}
        renderItem={({ item }) => (
          <Card>
            <Card.Title
              left={() => <ListingThumbnail storagePath={item.images[0]} size={64} />}
              title={item.title}
              subtitle={`${item.deletedAt ? 'Đã xóa' : statusLabels[item.status]} · ${item.price.toLocaleString('vi-VN')} VNĐ · ${item.city}`}
            />
            {!item.deletedAt ? (
              <Card.Actions>
                {item.status === 'pending' && (
                  <Button mode="text" textColor="#b3261e" onPress={() => setSelected({ listing: item, action: 'reject' })}>Từ chối</Button>
                )}
                {item.status === 'pending' && (
                  <Button mode="contained" onPress={() => setSelected({ listing: item, action: 'approve' })}>Duyệt tin</Button>
                )}
                {item.status === 'published'
                  ? <Button onPress={() => setSelected({ listing: item, action: 'hide' })}>Ẩn tin</Button>
                  : item.status === 'hidden'
                    ? <Button onPress={() => setSelected({ listing: item, action: 'publish' })}>Hiện tin</Button>
                    : null}
                <Button textColor="#b3261e" onPress={() => setSelected({ listing: item, action: 'delete' })}>Xóa tin</Button>
              </Card.Actions>
            ) : null}
          </Card>
        )}
      />
      <Portal>
        <Dialog visible={Boolean(selected)} onDismiss={() => setSelected(null)}>
          <Dialog.Title>{selected ? actionLabels[selected.action] : ''}</Dialog.Title>
          <Dialog.Content>
            <Text>
              {selected?.action === 'delete'
                ? 'Tin sẽ được gỡ khỏi hệ thống công khai và lưu trạng thái xóa trong lịch sử.'
                : selected?.action === 'reject'
                  ? `Từ chối “${selected.listing.title}”? Tin sẽ chuyển sang trạng thái đã ẩn.`
                  : `Bạn có chắc muốn ${selected ? actionLabels[selected.action].toLowerCase() : ''} “${selected?.listing.title ?? ''}”?`}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setSelected(null)} disabled={saving}>Hủy</Button>
            <Button onPress={moderate} loading={saving} disabled={saving}>Xác nhận</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  screen: { flex: 1 },
  container: { alignSelf: 'center', flex: 1, maxWidth: 1120, padding: 16, width: '100%' },
  list: { gap: 12, paddingVertical: 12 },
});

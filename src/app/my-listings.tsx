import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Card, Chip, HelperText, Text, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { SellerRevenue } from '@/domain/request/entities/SellerRevenue';
import { ListingThumbnail } from '@/presentation/components/ListingThumbnail';
import { SellerRevenueCard } from '@/presentation/components/SellerRevenueCard';
import { useAuth } from '@/presentation/hooks/useAuth';

const statusNames: Record<Listing['status'], string> = {
  draft: 'Bản nháp',
  pending: 'Chờ duyệt',
  published: 'Đang hiển thị',
  hidden: 'Đã ẩn',
  sold: 'Đã bán',
};

const statusColors: Record<Listing['status'], string> = {
  draft: '#e8eaf6',
  pending: '#fff3cd',
  published: '#d9f2e3',
  hidden: '#fce4ec',
  sold: '#e3e8ed',
};

export default function MyListingsScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revenue, setRevenue] = useState<SellerRevenue | null>(null);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueError, setRevenueError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setRevenueLoading(true);
    setError('');
    setRevenueError('');
    const [listingsResult, revenueResult] = await Promise.allSettled([
      di.getMyListingsUseCase.execute(),
      di.getSellerRevenueUseCase.execute(),
    ]);
    if (listingsResult.status === 'fulfilled') setListings(listingsResult.value);
    else setError(listingsResult.reason instanceof Error ? listingsResult.reason.message : 'Không thể tải tin đăng');
    if (revenueResult.status === 'fulfilled') setRevenue(revenueResult.value);
    else setRevenueError(revenueResult.reason instanceof Error ? revenueResult.reason.message : 'Không thể tải doanh thu');
    setLoading(false);
    setRevenueLoading(false);
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/auth/sign-in');
      setLoading(false);
      return;
    }
    void load();
  }, [authLoading, user, router, load]);

  const updateListing = async (id: string) => {
    setError('');
    try {
      await di.hideListingUseCase.execute(id);
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể cập nhật tin');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Title>Tin đăng của tôi</Title>
        <Button mode="text" onPress={load}>Tải lại</Button>
      </View>
      <SellerRevenueCard revenue={revenue} loading={revenueLoading} error={revenueError} />
      {loading ? <ActivityIndicator /> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {!loading && !error && listings.length === 0 ? <Text>Bạn chưa có tin đăng nào.</Text> : null}
      <FlatList
        data={listings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card>
            <Card.Content style={styles.listingRow}>
              <ListingThumbnail storagePath={item.images[0]} size={88} />
              <View style={styles.listingDetails}>
                <Text variant="titleMedium" numberOfLines={1}>{item.title}</Text>
                <Chip compact style={[styles.statusChip, { backgroundColor: statusColors[item.status] }]}>
                  {statusNames[item.status]}
                </Chip>
                <Text variant="titleSmall">{item.price.toLocaleString('vi-VN')} VNĐ</Text>
                <Text variant="bodySmall" numberOfLines={1}>{item.city}</Text>
                <Button
                  compact
                  mode="text"
                  style={styles.editButton}
                  onPress={() => router.push({ pathname: '/listing/edit/[id]', params: { id: item.id } })}
                >
                  Sửa
                </Button>
              </View>
            </Card.Content>
            {item.status === 'published' ? (
              <Card.Actions>
                <Button onPress={() => void updateListing(item.id)}>Ẩn tin</Button>
              </Card.Actions>
            ) : null}
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 12, padding: 16 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  list: { gap: 12, paddingBottom: 24 },
  listingRow: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 12 },
  listingDetails: { flex: 1, gap: 4 },
  statusChip: { alignSelf: 'flex-start' },
  editButton: { alignSelf: 'flex-start', marginLeft: -8 },
});

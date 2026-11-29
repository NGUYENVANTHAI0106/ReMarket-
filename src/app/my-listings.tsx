import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActivityIndicator, Button, Card, Chip, HelperText, Text, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { SellerRevenue } from '@/domain/request/entities/SellerRevenue';
import { ListingThumbnail } from '@/presentation/components/ListingThumbnail';
import { SellerRevenueCard } from '@/presentation/components/SellerRevenueCard';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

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
  const { width } = useWindowDimensions();
  const desktop = width >= 768;
  const { user, loading: authLoading } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [statusFilter, setStatusFilter] = useState<Listing['status'] | 'all'>('all');
  const visibleListings = statusFilter === 'all' ? listings : listings.filter(({ status }) => status === statusFilter);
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
    <View style={styles.screen}>
      <MarketplaceHeader />
      <View style={styles.container}>
      <View style={styles.header}>
        <Title style={{ fontWeight: '800' }}>Tin đăng của tôi</Title>
        <Button mode="contained" icon="plus" onPress={() => router.navigate('/sell')}>Đăng tin</Button>
      </View>
      <View style={styles.filters}>
        <Chip selected={statusFilter === 'all'} onPress={() => setStatusFilter('all')}>Tất cả</Chip>
        {(Object.keys(statusNames) as Listing['status'][]).map((status) => (
          <Chip key={status} selected={statusFilter === status} onPress={() => setStatusFilter(status)}>{statusNames[status]}</Chip>
        ))}
      </View>
      <SellerRevenueCard revenue={revenue} loading={revenueLoading} error={revenueError} />
      {loading ? <ActivityIndicator /> : null}
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {!loading && !error && visibleListings.length === 0 ? <Text>{statusFilter === 'all' ? 'Bạn chưa có tin đăng nào.' : 'Không có tin ở trạng thái này.'}</Text> : null}
      <FlatList
        data={visibleListings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card mode="outlined">
            <Card.Content style={styles.listingRow}>
              <ListingThumbnail storagePath={item.images[0]} size={88} />
              <View style={[styles.listingDetails, desktop && styles.desktopDetails]}>
                <Text variant="titleMedium" numberOfLines={1} style={desktop && styles.desktopTitle}>{item.title}</Text>
                <Chip compact style={[styles.statusChip, { backgroundColor: statusColors[item.status] }]}>
                  {statusNames[item.status]}
                </Chip>
                <Text variant="titleSmall" style={desktop && styles.desktopPrice}>{item.price.toLocaleString('vi-VN')} VNĐ</Text>
                <Text variant="bodySmall" numberOfLines={1} style={desktop && styles.desktopCity}>{item.city}</Text>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignSelf: 'center', flex: 1, gap: 12, maxWidth: 1120, padding: 16, width: '100%' },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  list: { gap: 12, paddingBottom: 24 },
  listingRow: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 12 },
  listingDetails: { flex: 1, gap: 4 },
  statusChip: { alignSelf: 'flex-start' },
  desktopDetails: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  desktopTitle: { flex: 2 },
  desktopPrice: { flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
  desktopCity: { flex: 1 },
  editButton: { alignSelf: 'flex-start', marginLeft: -8 },
});

import { ActivityIndicator, Card, HelperText, Text } from 'react-native-paper';
import { SellerRevenue } from '@/domain/request/entities/SellerRevenue';

type SellerRevenueCardProps = {
  revenue: SellerRevenue | null;
  loading: boolean;
  error?: string;
};

export function SellerRevenueCard({ revenue, loading, error }: SellerRevenueCardProps) {
  return (
    <Card mode="outlined">
      <Card.Title title="Doanh thu bán hàng" />
      <Card.Content style={{ gap: 8 }}>
        {loading ? <ActivityIndicator /> : null}
        {!loading && revenue ? (
          <>
            <Text variant="titleMedium">
              {revenue.totalRevenue.toLocaleString('vi-VN')} ₫
            </Text>
            <Text>{revenue.soldCount} đơn đã chốt hoặc hoàn tất</Text>
          </>
        ) : null}
        {error ? <HelperText type="error">{error}</HelperText> : null}
      </Card.Content>
    </Card>
  );
}

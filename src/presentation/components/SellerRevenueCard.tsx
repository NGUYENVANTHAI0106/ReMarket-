import { ActivityIndicator, Card, HelperText, Text } from 'react-native-paper';
import { SellerRevenue } from '@/domain/request/entities/SellerRevenue';

type SellerRevenueCardProps = {
  revenue: SellerRevenue | null;
  loading: boolean;
  error?: string;
};

export function SellerRevenueCard({ revenue, loading, error }: SellerRevenueCardProps) {
  return (
    <Card>
      <Card.Title title="Doanh thu bán hàng" />
      <Card.Content style={{ gap: 8 }}>
        {loading ? <ActivityIndicator /> : null}
        {!loading && revenue ? (
          <>
            <Text variant="titleMedium">
              Tổng doanh thu: {revenue.totalRevenue.toLocaleString('vi-VN')} VNĐ
            </Text>
            <Text>Số đơn đã bán: {revenue.soldCount}</Text>
          </>
        ) : null}
        {error ? <HelperText type="error">{error}</HelperText> : null}
      </Card.Content>
    </Card>
  );
}

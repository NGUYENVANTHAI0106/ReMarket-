import { useEffect, useState } from 'react';
import { ActivityIndicator, Text } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { ListingEditor } from '@/presentation/features/listing/ListingEditor';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!id) {
      setError('Không tìm thấy mã tin đăng.');
      setLoading(false);
      return () => { active = false; };
    }
    di.getListingByIdUseCase.execute(id)
      .then((result) => {
        if (!active) return;
        if (!result) setError('Không tìm thấy tin đăng hoặc bạn không có quyền sửa tin này.');
        else setListing(result);
      })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Không thể tải tin đăng');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <ActivityIndicator />;
  if (!listing) return <Text>{error || 'Không thể tải tin đăng.'}</Text>;
  return <ListingEditor listing={listing} onSaved={() => router.back()} />;
}

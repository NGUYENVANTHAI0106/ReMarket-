import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { ListingEditor } from '@/presentation/features/listing/ListingEditor';
import { useAuth } from '@/presentation/hooks/useAuth';

export default function SellScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && !user) router.replace('/auth/sign-in');
  }, [loading, router, user]);

  if (loading || !user) return <ActivityIndicator style={{ flex: 1 }} />;
  return (
    <ListingEditor
      listing={null}
      onSaved={(saved) => router.replace({ pathname: '/listing/[id]', params: { id: saved.id } })}
    />
  );
}

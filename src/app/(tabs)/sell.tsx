import { useEffect } from 'react';
import { ActivityIndicator } from 'react-native-paper';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ListingEditor } from '@/presentation/features/listing/ListingEditor';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

export default function SellScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();
  useEffect(() => {
    if (!loading && !user) router.replace('/auth/sign-in');
  }, [loading, router, user]);

  if (loading || !user) return <ActivityIndicator style={{ flex: 1 }} />;
  return (
    <View style={styles.screen}>
      <MarketplaceHeader />
      <ListingEditor
        listing={null}
        onSaved={(saved) => router.replace({ pathname: '/listing/[id]', params: { id: saved.id } })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});

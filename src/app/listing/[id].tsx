import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Text, Title } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    di.getListingByIdUseCase.execute(id).then(setListing).catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải tin'));
  }, [id]);

  const contact = async () => {
    if (!id) return;
    const conversation = await di.startConversationUseCase.execute(id);
    router.push({ pathname: '/chat/[id]', params: { id: conversation.id } });
  };

  const favorite = async () => {
    if (!id) return;
    await di.toggleFavoriteUseCase.execute(id);
  };

  const request = async () => {
    if (!id) return;
    await di.createPurchaseRequestUseCase.execute(id);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {listing ? (
        <>
          <Title>{listing.title}</Title>
          <Text>{listing.price.toLocaleString('vi-VN')} đ</Text>
          <Text>{listing.city} · {listing.condition}</Text>
          <Text style={styles.description}>{listing.description}</Text>
          <View style={styles.actions}>
            <Button mode="outlined" onPress={favorite}>Yêu thích</Button>
            <Button mode="outlined" onPress={contact}>Nhắn người bán</Button>
            <Button mode="contained" onPress={request}>Gửi yêu cầu mua</Button>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 16, gap: 12 },
  description: { lineHeight: 22 },
  actions: { gap: 8 },
  error: { color: 'red' },
});

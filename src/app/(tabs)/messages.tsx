import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Card, Text, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Conversation } from '@/domain/chat/entities/Chat';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

export default function MessagesScreen() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push('/auth/sign-in');
      setLoading(false);
      return;
    }
    di.chatRepository.listConversations()
      .then(setItems)
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải cuộc trò chuyện'))
      .finally(() => setLoading(false));
  }, [authLoading, user, router]);

  return (
    <View style={styles.screen}>
      <MarketplaceHeader />
      <View style={styles.container}>
      <Title>Tin nhắn</Title>
      {loading ? <ActivityIndicator /> : null}
      {error ? <Text>{error}</Text> : null}
      {!loading && !error && items.length === 0 ? <Text>Chưa có cuộc trò chuyện</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card onPress={() => router.push({ pathname: '/chat/[id]', params: { id: item.id } })}>
            <Card.Title title={`Cuộc trò chuyện ${item.id.slice(0, 8)}`} subtitle={`Tin ${item.listingId.slice(0, 8)}`} />
          </Card>
        )}
      />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignSelf: 'center', flex: 1, maxWidth: 1120, padding: 16, width: '100%' },
  list: { gap: 12, paddingVertical: 12 },
});

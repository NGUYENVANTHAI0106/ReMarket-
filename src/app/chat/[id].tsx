import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Text, TextInput, useTheme } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import type { Message } from '@/domain/chat/entities/Chat';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

function mergeMessages(current: Message[], incoming: Message[]) {
  const byId = new Map(current.map((message) => [message.id, message]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  return <ConversationScreen key={JSON.stringify([id, user?.id])} id={id} />;
}

function ConversationScreen({ id }: { id: string }) {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, loading: authLoading } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const userId = user?.id;

  useEffect(() => {
    if (authLoading) return;
    if (!userId) {
      router.replace('/auth/sign-in');
      return;
    }
    if (!id) {
      setLoading(false);
      setLoadError(true);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(false);
    const unsubscribe = di.chatRepository.subscribeMessages(id, (message) => {
      if (active) setMessages((current) => mergeMessages(current, [message]));
    });
    di.chatRepository.listMessages(id)
      .then((history) => { if (active) setMessages((current) => mergeMessages(current, history)); })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [authLoading, id, retry, router, userId]);

  const send = async () => {
    if (!id || !userId || !body.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      const message = await di.sendMessageUseCase.execute(id, body);
      setMessages((current) => mergeMessages(current, [message]));
      setBody('');
    } catch {
      setError('Không thể gửi tin nhắn. Hãy thử lại.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <MarketplaceHeader />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
          <View style={[styles.heading, { borderBottomColor: colors.outlineVariant }]}>
            <Button icon="arrow-left" onPress={() => router.navigate('/messages')}>Hộp thoại</Button>
            <Text variant="titleMedium" accessibilityRole="header">Trò chuyện</Text>
          </View>
          {loading && <ActivityIndicator style={styles.feedback} accessibilityLabel="Đang tải hội thoại" />}
          {loadError && <Button onPress={() => setRetry((previous) => previous + 1)}>Không thể tải hội thoại. Thử lại</Button>}
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messages}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={!loading && !loadError ? <Text style={styles.feedback}>Chưa có tin nhắn. Hãy bắt đầu trò chuyện.</Text> : undefined}
            renderItem={({ item }) => {
              const own = item.senderId === userId;
              return (
                <View style={[styles.message, {
                  alignSelf: own ? 'flex-end' : 'flex-start',
                  backgroundColor: own ? colors.primary : colors.surfaceVariant,
                }]}>
                  <Text style={{ color: own ? colors.onPrimary : colors.onSurfaceVariant }}>{item.body}</Text>
                </View>
              );
            }}
          />
          {!!error && <Text accessibilityLiveRegion="polite" style={[styles.feedback, { color: colors.error }]}>{error}</Text>}
          <View style={[styles.composer, { borderTopColor: colors.outlineVariant }]}>
            <TextInput mode="outlined" value={body} onChangeText={setBody} accessibilityLabel="Tin nhắn" placeholder="Nhập tin nhắn" style={styles.input} editable={!sending} />
            <Button mode="contained" onPress={send} loading={sending} disabled={!userId || loadError || !body.trim() || sending} contentStyle={{ minHeight: 44 }}>Gửi</Button>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { alignSelf: 'center', flex: 1, maxWidth: 1120, padding: 16, width: '100%' },
  panel: { flex: 1, borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderBottomWidth: 1 },
  messages: { gap: 8, padding: 16 },
  message: { maxWidth: '80%', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12 },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderTopWidth: 1 },
  input: { flex: 1 },
  feedback: { margin: 12 },
});

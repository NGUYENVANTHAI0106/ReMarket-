import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { Button, Text, TextInput, Title } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { di } from '@/core/di/container';
import { Message } from '@/domain/chat/entities/Chat';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const listRef = useRef<FlatList<Message>>(null);

  useEffect(() => {
    if (!id) return;
    di.chatRepository.listMessages(id).then(setMessages).catch((caught) => setError(caught instanceof Error ? caught.message : 'Không thể tải tin nhắn'));
    return di.chatRepository.subscribeMessages(id, (message) => {
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current, message]);
    });
  }, [id]);

  const send = async () => {
    if (!id) return;
    setError('');
    try {
      const message = await di.sendMessageUseCase.execute(id, body);
      setMessages((current) => [...current, message]);
      setBody('');
      listRef.current?.scrollToEnd();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể gửi tin');
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      <Title>Trò chuyện</Title>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messages}
        renderItem={({ item }) => (
          <View style={styles.message}>
            <Text>{item.body}</Text>
          </View>
        )}
      />
      <View style={styles.composer}>
        <TextInput mode="outlined" value={body} onChangeText={setBody} placeholder="Nhập tin nhắn" style={styles.input} />
        <Button mode="contained" onPress={send} disabled={!body.trim()}>Gửi</Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  messages: { gap: 8, paddingVertical: 12 },
  message: { alignSelf: 'flex-start', maxWidth: '80%', padding: 10, borderRadius: 12, backgroundColor: '#ece7f5' },
  composer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1 },
  error: { color: 'red' },
});

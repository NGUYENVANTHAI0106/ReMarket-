import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, SegmentedButtons, TextInput, Title } from 'react-native-paper';
import { di } from '@/core/di/container';

export default function SellScreen() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('');
  const [condition, setCondition] = useState<'new' | 'like_new' | 'good' | 'fair' | 'poor'>('good');
  const [categoryId, setCategoryId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiController, setAiController] = useState<AbortController | null>(null);

  const suggestWithAI = async () => {
    aiController?.abort();
    const controller = new AbortController();
    setAiController(controller);
    setAiLoading(true);
    setAiText('');
    setError('');
    try {
      const stream = di.streamListingSuggestionUseCase.execute({
        keywords: title,
        condition,
        price: Number(price),
        highlights: description,
      }, controller.signal);
      let text = '';
      for await (const delta of stream) {
        text += delta;
        setAiText(text);
      }
    } catch (caught) {
      if (!(caught instanceof DOMException) && !(caught instanceof Error && caught.name === 'AbortError')) {
        setError(caught instanceof Error ? caught.message : 'AI không khả dụng');
      }
    } finally {
      setAiLoading(false);
      setAiController(null);
    }
  };

  const cancelAI = () => aiController?.abort();

  const publish = async () => {
    setLoading(true);
    setError('');
    try {
      const draft = await di.createListingUseCase.execute({
        title,
        description,
        price: Number(price),
        city,
        categoryId,
        condition,
      });
      await di.listingRepository.publish(draft.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Không thể đăng tin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Title>Đăng tin</Title>
      <TextInput label="Tên tin" value={title} onChangeText={setTitle} />
      <TextInput label="Mô tả" value={description} onChangeText={setDescription} multiline />
      <TextInput label="Giá (VND)" value={price} onChangeText={setPrice} keyboardType="numeric" />
      <TextInput label="Tỉnh/thành" value={city} onChangeText={setCity} />
      <TextInput label="Category ID" value={categoryId} onChangeText={setCategoryId} />
      <SegmentedButtons
        value={condition}
        onValueChange={(value) => setCondition(value as typeof condition)}
        buttons={[
          { value: 'new', label: 'Mới' },
          { value: 'like_new', label: 'Như mới' },
          { value: 'good', label: 'Tốt' },
        ]}
      />
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {aiText ? <TextInput label="Gợi ý AI" value={aiText} onChangeText={setAiText} multiline /> : null}
      <Button mode="outlined" onPress={suggestWithAI} loading={aiLoading} disabled={aiLoading || !title.trim()}>
        ✨ AI gợi ý mô tả
      </Button>
      {aiLoading ? <Button mode="text" onPress={cancelAI}>Huỷ gợi ý</Button> : null}
      {aiText ? <Button mode="text" onPress={() => setDescription(aiText)}>Sử dụng gợi ý</Button> : null}
      <Button mode="contained" loading={loading} onPress={publish} style={styles.button}>Đăng bán</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  button: { marginTop: 8 },
});

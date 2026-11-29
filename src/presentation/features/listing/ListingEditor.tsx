import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Button, HelperText, IconButton, Menu, Text, TextInput, Title } from 'react-native-paper';
import { useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Category, Listing, ListingImageUpload } from '@/domain/catalog/entities/Listing';
import { useAuth } from '@/presentation/hooks/useAuth';

type EditorImage = {
  key: string;
  uri: string;
  storagePath?: string;
  upload?: ListingImageUpload;
};

type ListingEditorProps = {
  listing: Listing | null;
  onSaved?: (listing: Listing) => void;
};

const conditionOptions: { value: Listing['condition']; label: string }[] = [
  { value: 'new', label: 'Mới' },
  { value: 'like_new', label: 'Như mới' },
  { value: 'good', label: 'Tốt' },
  { value: 'fair', label: 'Khá' },
  { value: 'poor', label: 'Cũ' },
];

export function ListingEditor({ listing, onSaved }: ListingEditorProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState(listing?.title ?? '');
  const [description, setDescription] = useState(listing?.description ?? '');
  const [price, setPrice] = useState(listing ? String(listing.price) : '');
  const [city, setCity] = useState(listing?.city ?? '');
  const [condition, setCondition] = useState<Listing['condition']>(listing?.condition ?? 'good');
  const [categoryId, setCategoryId] = useState(listing?.categoryId ?? '');
  const [categories, setCategories] = useState<Category[]>([]);
  const [images, setImages] = useState<EditorImage[]>([]);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [conditionMenuOpen, setConditionMenuOpen] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiController, setAiController] = useState<AbortController | null>(null);
  const imageKeySequence = useRef(0);
  const savedDraft = useRef<Listing | null>(null);

  const selectedCategory = useMemo(() => categories.find((item) => item.id === categoryId), [categories, categoryId]);

  useEffect(() => {
    let active = true;
    di.listCategoriesUseCase.execute()
      .then((result) => {
        if (!active) return;
        setCategories(result);
        if (!listing && result[0]) setCategoryId((current) => current || result[0].id);
      })
      .catch((caught) => {
        if (active) {
          setError(getListingErrorMessage(caught));
          setErrorDetails(getOriginalErrorMessage(caught));
        }
      });

    if (listing) {
      setTitle(listing.title);
      setDescription(listing.description);
      setPrice(String(listing.price));
      setCity(listing.city);
      setCondition(listing.condition);
      setCategoryId(listing.categoryId);
      setImages(listing.images.map((storagePath, index) => ({
        key: `stored-${index}-${storagePath}`,
        storagePath,
        uri: '',
      })));
      Promise.all(listing.images.map(async (storagePath) => ({
        storagePath,
        uri: await di.getListingImageUrlUseCase.execute(storagePath),
      }))).then((resolved) => {
        if (!active) return;
        const urls = new Map(resolved.map((item) => [item.storagePath, item.uri]));
        setImages((current) => current.map((image) => ({ ...image, uri: urls.get(image.storagePath ?? '') ?? image.uri })));
      }).catch((caught) => {
        if (active) {
          setError(getListingErrorMessage(caught));
          setErrorDetails(getOriginalErrorMessage(caught));
        }
      });
    }

    return () => { active = false; };
  }, [listing]);

  const pickImages = async () => {
    if (images.length >= 5) return;
    let result: ImagePicker.ImagePickerResult;
    try {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 5 - images.length,
        quality: 0.85,
        base64: true,
      });
    } catch (caught) {
      setError(getListingErrorMessage(caught));
      setErrorDetails(getOriginalErrorMessage(caught));
      return;
    }
    if (result.canceled) return;

    const selected = result.assets.map((asset) => {
      const mimeType = getImageMimeType(asset.mimeType, asset.fileName, asset.uri);
      return {
        key: `picked-${imageKeySequence.current++}`,
        uri: asset.uri,
        upload: {
          uri: asset.uri,
          mimeType,
          fileName: asset.fileName ?? undefined,
          fileSize: asset.fileSize,
          base64: asset.base64,
        },
      };
    });
    if (selected.some((image) => !image.upload.mimeType || !['image/jpeg', 'image/png', 'image/webp'].includes(image.upload.mimeType))) {
      setError('Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.');
      setErrorDetails('');
      return;
    }
    if (selected.some((image) => (image.upload.fileSize ?? 0) > 5 * 1024 * 1024)) {
      setError('Mỗi ảnh không được vượt quá 5 MB.');
      setErrorDetails('');
      return;
    }
    setError('');
    setErrorDetails('');
    setImages((current) => [...current, ...selected].slice(0, 5));
  };

  const removeImage = (key: string) => {
    setImages((current) => current.filter((image) => image.key !== key));
  };

  const imageBase64 = images
    .map((image) => image.uri.match(/^data:image\/[^;]+;base64,(.+)$/)?.[1] ?? image.upload?.base64)
    .find((data): data is string => Boolean(data));

  const suggestWithAI = async () => {
    aiController?.abort();
    const controller = new AbortController();
    setAiController(controller);
    setAiLoading(true);
    setAiText('');
    setError('');
    setErrorDetails('');
    try {
      const stream = di.streamListingSuggestionUseCase.execute({
        keywords: [title, selectedCategory?.name].filter(Boolean).join(' · '),
        condition,
        price: Number(price),
        highlights: description,
        imageBase64,
      }, controller.signal);
      let text = '';
      for await (const delta of stream) {
        text += delta;
        setAiText(text);
      }
      if (!text.trim()) throw new Error('AI_EMPTY_RESPONSE');
    } catch (caught) {
      if (caught instanceof Error && caught.name === 'AbortError') return;
      if (caught instanceof Error && caught.message === 'UNAUTHENTICATED') {
        router.replace('/auth/sign-in');
      } else {
        setError(getListingErrorMessage(caught));
        setErrorDetails(getOriginalErrorMessage(caught));
      }
    } finally {
      setAiLoading(false);
      setAiController(null);
    }
  };

  const save = async () => {
    if (loading) return;
    if (!user) {
      router.replace('/auth/sign-in');
      return;
    }
    setErrorDetails('');
    if (images.length < 1 || images.length > 5) {
      setError('Thêm từ 1 đến 5 ảnh sản phẩm trước khi lưu.');
      return;
    }
    setLoading(true);
    setError('');
    setErrorDetails('');
    setSuccess('');
    let draft: Listing | null = null;
    let committed = false;
    const uploadedPaths: string[] = [];
    try {
      const imagePaths = images.map((image) => image.storagePath ?? image.uri);
      draft = savedDraft.current ?? listing;
      if (!draft) {
        draft = await di.createListingUseCase.execute({
          title,
          description,
          price: Number(price),
          city,
          categoryId,
          condition,
          imagePaths,
          imageUploads: images.flatMap((image) => image.upload ? [image.upload] : []),
        });
        if (draft.isLocal) {
          setSuccess('Bản nháp và ảnh đã được lưu trên thiết bị. Hãy kết nối mạng để đồng bộ.');
          return;
        }
        savedDraft.current = draft;
      }

      const finalPaths: string[] = [];
      for (const [position, image] of images.entries()) {
        if (image.storagePath) {
          finalPaths.push(image.storagePath);
        } else if (image.upload) {
          const path = await di.uploadListingImageUseCase.execute(draft.id, image.upload, position);
          uploadedPaths.push(path);
          finalPaths.push(path);
        }
      }

      const updated = await di.updateListingUseCase.execute(draft.id, {
        title,
        description,
        price: Number(price),
        city,
        categoryId,
        condition,
        imagePaths: finalPaths,
      }, draft.version);
      committed = true;
      savedDraft.current = updated;
      setImages(images.map((image, position) => ({ ...image, storagePath: finalPaths[position], upload: undefined })));
      const submitting = updated.status === 'draft';
      const saved = submitting ? await di.publishListingUseCase.execute(updated.id) : updated;
      savedDraft.current = saved;
      setSuccess(submitting ? 'Đã gửi tin đăng, chờ quản trị viên duyệt.' : 'Đã cập nhật tin đăng.');
      onSaved?.(saved);
    } catch (caught) {
      let message = getListingErrorMessage(caught);
      if (isAuthenticationError(caught)) router.replace('/auth/sign-in');
      if (caught instanceof Error && caught.message.startsWith('IMAGE_CLEANUP_FAILED')) committed = true;
      if (!committed && uploadedPaths.length) {
        try {
          await di.deleteUploadedImagesUseCase.execute(uploadedPaths);
        } catch {
          message = `${message} Không thể dọn ảnh tải lên dở dang; vui lòng thử lưu lại.`;
        }
      }
      setError(message);
      setErrorDetails(getOriginalErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  const currentCondition = conditionOptions.find((item) => item.value === condition)?.label ?? 'Tốt';

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Title>{listing ? 'Chỉnh sửa tin đăng' : 'Đăng tin'}</Title>
      <TextInput mode="outlined" label="Tên tin" value={title} onChangeText={setTitle} maxLength={120} />
      <TextInput mode="outlined" label="Mô tả" value={description} onChangeText={setDescription} multiline />
      <TextInput mode="outlined" label="Giá (VND)" value={price} onChangeText={setPrice} keyboardType="numeric" />
      <TextInput mode="outlined" label="Tỉnh/thành" value={city} onChangeText={setCity} />
      <Menu
        visible={categoryMenuOpen}
        onDismiss={() => setCategoryMenuOpen(false)}
        anchor={<Button mode="outlined" onPress={() => setCategoryMenuOpen(true)}>{selectedCategory?.name ?? 'Chọn danh mục'}</Button>}
      >
        {categories.map((category) => (
          <Menu.Item
            key={category.id}
            title={category.name}
            onPress={() => {
              setCategoryId(category.id);
              setCategoryMenuOpen(false);
            }}
          />
        ))}
      </Menu>
      <Menu
        visible={conditionMenuOpen}
        onDismiss={() => setConditionMenuOpen(false)}
        anchor={<Button mode="outlined" onPress={() => setConditionMenuOpen(true)}>Tình trạng: {currentCondition}</Button>}
      >
        {conditionOptions.map((option) => (
          <Menu.Item
            key={option.value}
            title={option.label}
            onPress={() => {
              setCondition(option.value);
              setConditionMenuOpen(false);
            }}
          />
        ))}
      </Menu>

      <View style={styles.section}>
        <View style={styles.imageHeader}>
          <Text variant="titleMedium">Ảnh sản phẩm ({images.length}/5)</Text>
          <Button mode="outlined" onPress={pickImages} disabled={loading || images.length >= 5}>Thêm ảnh</Button>
        </View>
        <ScrollView horizontal contentContainerStyle={styles.imageList}>
          {images.map((image) => (
            <View key={image.key} style={styles.imageItem}>
              {image.uri ? <Image source={{ uri: image.uri }} style={styles.image} /> : <View style={[styles.image, styles.imagePlaceholder]} />}
              <IconButton
                icon="close-circle"
                accessibilityLabel="Xóa ảnh"
                style={styles.removeButton}
                onPress={() => removeImage(image.key)}
                disabled={loading}
              />
            </View>
          ))}
        </ScrollView>
        <Text variant="bodySmall">Chọn từ 1 đến 5 ảnh JPEG, PNG hoặc WebP (tối đa 5 MB/ảnh).</Text>
      </View>

      {error ? <HelperText type="error">{error}</HelperText> : null}
      {errorDetails
        ? <HelperText type="error">Chi tiết từ Supabase: {errorDetails}</HelperText>
        : null}
      {success ? <HelperText type="info">{success}</HelperText> : null}
      {aiText ? <TextInput mode="outlined" label="Gợi ý AI" value={aiText} onChangeText={setAiText} multiline /> : null}
      <Button mode="outlined" onPress={suggestWithAI} loading={aiLoading} disabled={aiLoading || (!title.trim() && !imageBase64)}>
        {imageBase64 ? 'AI phân tích ảnh và viết mô tả' : 'AI gợi ý mô tả'}
      </Button>
      {images.length > 0 && <Text variant="bodySmall">{imageBase64 ? 'AI sẽ đọc ảnh mới chọn đầu tiên. Kiểm tra lại nhận xét trước khi dùng.' : 'Thêm một ảnh mới để AI phân tích.'}</Text>}
      {aiLoading ? <Button mode="text" onPress={() => aiController?.abort()}>Huỷ gợi ý</Button> : null}
      {aiText ? <Button mode="text" onPress={() => setDescription(aiText)}>Sử dụng gợi ý</Button> : null}
      <Button mode="contained" loading={loading} disabled={loading} onPress={save} style={styles.button}>
        {listing && listing.status !== 'draft' ? 'Lưu thay đổi' : 'Gửi duyệt'}
      </Button>
    </ScrollView>
  );
}

function getImageMimeType(mimeType?: string | null, fileName?: string | null, uri?: string): string | undefined {
  if (mimeType) return mimeType.toLowerCase();
  const source = fileName || uri || '';
  const extension = source.split('?')[0].split('.').pop()?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  return undefined;
}

function getListingErrorMessage(error: unknown): string {
  const message = getOriginalErrorMessage(error);
  const status = getErrorField(error, 'status') ?? getErrorField(error, 'statusCode');
  const code = getErrorField(error, 'code');
  if (
    message === 'FORBIDDEN'
    || message.startsWith('FORBIDDEN_IMAGE_PATH')
    || status === '403'
    || code === '42501'
    || message.toLowerCase().includes('row-level security')
  ) {
    return message.startsWith('FORBIDDEN_IMAGE_PATH')
      ? 'Đường dẫn ảnh không thuộc tin đăng của tài khoản hiện tại. Hãy chọn lại ảnh rồi thử lại.'
      : 'Bạn không có quyền thao tác với tin đăng hoặc ảnh này. Hãy tải lại tin và thử lại.';
  }
  if (status === '401' || code === 'UNAUTHENTICATED') return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  if (message === 'VALIDATION_ERROR') return 'Kiểm tra thông tin và chọn từ 1 đến 5 ảnh sản phẩm.';
  if (message.startsWith('IMAGE_TOO_LARGE')) return 'Mỗi ảnh không được vượt quá 5 MB.';
  if (message === 'UNSUPPORTED_IMAGE_TYPE') return 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.';
  if (message === 'UNAUTHENTICATED') return 'Đăng nhập để tạo hoặc chỉnh sửa tin đăng.';
  if (message === 'AI_IMAGE_INVALID') return 'AI chỉ nhận ảnh JPEG, PNG hoặc WebP tối đa 5 MB. Hãy chọn ảnh khác.';
  if (message === 'AI_IMAGE_UNSUPPORTED') return 'Nhà cung cấp AI hiện chưa hỗ trợ phân tích ảnh.';
  if (message === 'RATE_LIMITED') return 'AI đang quá tải hoặc đã hết hạn mức. Vui lòng thử lại sau.';
  if (message === 'AI_PROVIDER_ERROR' || message === 'AI_EMPTY_RESPONSE') return 'AI chưa trả về được gợi ý. Bạn có thể thử lại hoặc tự nhập mô tả.';
  if (message === 'AI_NOT_CONFIGURED' || message === 'AI_FUNCTION_UNAVAILABLE') return 'AI chưa sẵn sàng trên máy chủ. Bạn vẫn có thể tự nhập mô tả.';
  if (code === '23514' && message.includes('listings_status_check')) return 'Máy chủ chưa hỗ trợ trạng thái chờ duyệt. Bản nháp đã được lưu. Bạn có thể mở lại trong Tin đăng của tôi và gửi duyệt sau.';
  if (message === 'CONFLICT') return 'Tin đã được thay đổi ở nơi khác. Tải lại rồi thử lại.';
  if (message.includes('Failed to fetch') || message.includes('Network request failed')) return 'Không thể kết nối máy chủ. Hãy kiểm tra mạng rồi thử lại.';
  if (status || code) return 'Không thể lưu tin đăng. Chi tiết lỗi từ Supabase ở bên dưới.';
  return message || 'Không thể lưu tin đăng.';
}

function getOriginalErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return '';
}

function getErrorField(error: unknown, field: 'code' | 'status' | 'statusCode'): string | undefined {
  if (typeof error !== 'object' || error === null || !(field in error)) return undefined;
  const value = (error as Record<'code' | 'status' | 'statusCode', unknown>)[field];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : undefined;
}

function isAuthenticationError(error: unknown): boolean {
  return getOriginalErrorMessage(error) === 'UNAUTHENTICATED'
    || getErrorField(error, 'status') === '401'
    || getErrorField(error, 'statusCode') === '401'
    || getErrorField(error, 'code') === 'UNAUTHENTICATED';
}

const styles = StyleSheet.create({
  container: { alignSelf: 'center', flexGrow: 1, gap: 12, maxWidth: 800, padding: 16, width: '100%' },
  section: { gap: 8, marginTop: 4 },
  imageHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  imageList: { gap: 10, paddingVertical: 6 },
  imageItem: { height: 112, position: 'relative', width: 112 },
  image: { borderRadius: 8, height: 112, width: 112 },
  imagePlaceholder: { backgroundColor: '#e5e7eb' },
  removeButton: { backgroundColor: 'white', position: 'absolute', right: -8, top: -8 },
  button: { marginTop: 8 },
});

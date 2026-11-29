import { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActivityIndicator, Avatar, Button, Chip, HelperText, Text, Title } from 'react-native-paper';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import { Listing } from '@/domain/catalog/entities/Listing';
import { useAuth } from '@/presentation/hooks/useAuth';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';

const conditionLabels: Record<Listing['condition'], string> = {
  new: 'Mới',
  like_new: 'Như mới',
  good: 'Tốt',
  fair: 'Khá',
  poor: 'Cũ',
};

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { user, loading: authLoading } = useAuth();
  const [listing, setListing] = useState<Listing | null>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [favorite, setFavorite] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    setLoading(true);
    setError('');

    const load = async () => {
      try {
        const result = await di.getListingByIdUseCase.execute(id);
        if (!active) return;
        setListing(result);
        setImageUrls([]);
        setActiveImage(0);
        if (!result) return;
        const urls = await Promise.all(result.images.map((path) => di.getListingImageUrlUseCase.execute(path)));
        if (active) setImageUrls(urls);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : 'Không thể tải tin');
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    let active = true;
    if (!id || authLoading || !user) {
      setFavorite(false);
      return () => { active = false; };
    }
    di.isFavoriteUseCase.execute(id)
      .then((result) => { if (active) setFavorite(result); })
      .catch((caught) => {
        if (!active) return;
        if (caught instanceof Error && caught.message === 'UNAUTHENTICATED') router.replace('/auth/sign-in');
        else setError(caught instanceof Error ? caught.message : 'Không thể kiểm tra yêu thích');
      });
    return () => { active = false; };
  }, [authLoading, id, router, user]);

  const requireSignIn = () => {
    router.push('/auth/sign-in');
  };

  const toggleFavorite = async () => {
    if (authLoading || favoriteLoading) return;
    if (!user) {
      requireSignIn();
      return;
    }
    if (!id) return;
    const previous = favorite;
    setFavorite(!previous);
    setFavoriteLoading(true);
    setError('');
    try {
      setFavorite(await di.toggleFavoriteUseCase.execute(id));
    } catch (caught) {
      setFavorite(previous);
      const message = caught instanceof Error ? caught.message : '';
      if (message === 'UNAUTHENTICATED') requireSignIn();
      else setError(message || 'Không thể cập nhật yêu thích');
    } finally {
      setFavoriteLoading(false);
    }
  };

  const contactSeller = async () => {
    if (authLoading) return;
    if (!user) {
      requireSignIn();
      return;
    }
    if (!id) return;
    setError('');
    try {
      const conversation = await di.startConversationUseCase.execute(id);
      router.push({ pathname: '/chat/[id]', params: { id: conversation.id } });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '';
      if (message === 'UNAUTHENTICATED') requireSignIn();
      else setError(message || 'Không thể bắt đầu trò chuyện');
    }
  };

  const requestPurchase = async () => {
    if (authLoading) return;
    if (!user) {
      requireSignIn();
      return;
    }
    if (!id) return;
    setError('');
    setNotice('');
    try {
      await di.createPurchaseRequestUseCase.execute(id);
      setNotice('Đã gửi yêu cầu mua. Người bán sẽ phản hồi trong mục yêu cầu.');
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '';
      if (message === 'UNAUTHENTICATED') requireSignIn();
      else setError(message || 'Không thể gửi yêu cầu mua');
    }
  };

  const isOwner = Boolean(user && listing && user.id === listing.sellerId);
  const isWide = width >= 768;
  const sellerInitial = listing?.sellerDisplayName?.trim().slice(0, 1).toUpperCase() || 'N';

  if (loading && !listing) {
    return <View style={styles.center}><ActivityIndicator /></View>;
  }

  return (
    <View style={styles.screen}>
      <MarketplaceHeader />
      <ScrollView contentContainerStyle={styles.container}>
      {error ? <HelperText type="error">{error}</HelperText> : null}
      {notice ? <HelperText type="info">{notice}</HelperText> : null}
      {!listing ? (
        <Text>Không tìm thấy tin đăng.</Text>
      ) : (
        <View style={[styles.content, isWide ? styles.contentWide : styles.contentNarrow]}>
          <View style={styles.gallery}>
            {imageUrls.length ? (
              <Image source={{ uri: imageUrls[activeImage] }} style={styles.mainImage} resizeMode="cover" />
            ) : (
              <View style={[styles.mainImage, styles.imagePlaceholder]}>
                {loading ? <ActivityIndicator /> : <Text>Chưa có ảnh sản phẩm</Text>}
              </View>
            )}
            {imageUrls.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
                {imageUrls.map((uri, index) => (
                  <Button
                    key={`${uri}-${index}`}
                    compact
                    onPress={() => setActiveImage(index)}
                    accessibilityLabel={`Xem ảnh ${index + 1}`}
                    style={[styles.thumbnailButton, index === activeImage && styles.thumbnailActive]}
                    contentStyle={styles.thumbnailContent}
                  >
                    <Image source={{ uri }} style={styles.thumbnailImage} resizeMode="cover" />
                  </Button>
                ))}
              </ScrollView>
            ) : null}
          </View>

          <View style={styles.details}>
            <View style={styles.information}>
              <Title style={styles.title}>{listing.title}</Title>
              <Text variant="headlineSmall" style={styles.price}>
                {listing.price.toLocaleString('vi-VN')} ₫
              </Text>
              <View style={styles.metadata}>
                <Chip compact>{conditionLabels[listing.condition]}</Chip>
                <Text variant="bodyMedium">{listing.city}</Text>
              </View>

              <View style={styles.seller}>
                <Avatar.Text size={44} label={sellerInitial} />
                <View style={styles.sellerText}>
                  <Text variant="labelMedium">Người bán</Text>
                  <Text variant="titleMedium">{listing.sellerDisplayName || 'Thành viên ReMarket'}</Text>
                </View>
              </View>

              <View style={styles.descriptionBlock}>
                <Text variant="titleMedium">Mô tả chi tiết</Text>
                <Text variant="bodyLarge" style={styles.description}>{listing.description}</Text>
              </View>
            </View>

            {isOwner ? (
              <Button
                mode="contained"
                icon="pencil-outline"
                onPress={() => router.push({ pathname: '/listing/edit/[id]', params: { id: listing.id } })}
              >
                Chỉnh sửa tin đăng
              </Button>
            ) : (
              <View style={styles.actions}>
                <View style={styles.secondaryActions}>
                  <Button
                    mode="outlined"
                    icon={favorite ? 'heart' : 'heart-outline'}
                    textColor={favorite ? '#B3261E' : undefined}
                    loading={favoriteLoading}
                    disabled={favoriteLoading || authLoading}
                    onPress={toggleFavorite}
                    style={styles.actionButton}
                    labelStyle={styles.actionLabel}
                  >
                    {favorite ? 'Đã yêu thích' : 'Yêu thích'}
                  </Button>
                  <Button
                    mode="outlined"
                    icon="message-text-outline"
                    onPress={contactSeller}
                    style={styles.actionButton}
                    labelStyle={styles.actionLabel}
                  >
                    Chat với người bán
                  </Button>
                </View>
                <Button mode="contained" icon="cart-arrow-down" onPress={requestPurchase}>
                  Gửi yêu cầu mua
                </Button>
              </View>
            )}
          </View>
        </View>
      )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  container: {
    alignSelf: 'center',
    flexGrow: 1,
    maxWidth: 1120,
    padding: 24,
    width: '100%',
  },
  content: { width: '100%' },
  contentWide: { flexDirection: 'row', gap: 24 },
  contentNarrow: { flexDirection: 'column', gap: 20 },
  gallery: { flex: 1.1, gap: 12, minWidth: 0 },
  mainImage: { aspectRatio: 4 / 3, borderRadius: 16, width: '100%' },
  imagePlaceholder: { alignItems: 'center', backgroundColor: '#e8eaf0', justifyContent: 'center' },
  thumbnails: { gap: 8, paddingVertical: 2 },
  thumbnailButton: { borderRadius: 10, margin: 0, overflow: 'hidden', padding: 2 },
  thumbnailActive: { borderColor: '#6750A4', borderWidth: 2 },
  thumbnailContent: { height: 64, width: 86 },
  thumbnailImage: { borderRadius: 6, height: 60, width: 82 },
  details: { flex: 0.9, gap: 20, justifyContent: 'space-between', minWidth: 0 },
  information: { gap: 16 },
  title: { fontSize: 28, fontWeight: '700', lineHeight: 36 },
  price: { color: '#6750A4', fontWeight: '700' },
  metadata: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  seller: { alignItems: 'center', borderRadius: 12, flexDirection: 'row', gap: 12, paddingVertical: 8 },
  sellerText: { gap: 2 },
  descriptionBlock: { gap: 8 },
  description: { lineHeight: 24 },
  actions: { gap: 12 },
  secondaryActions: { flexDirection: 'row', gap: 12 },
  actionButton: { flex: 1, minWidth: 0 },
  actionLabel: { fontSize: 12 },
});

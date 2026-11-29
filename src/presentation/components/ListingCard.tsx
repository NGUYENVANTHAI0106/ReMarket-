import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Text, useTheme } from 'react-native-paper';
import { Heart, ImageOff, MapPin } from 'lucide-react-native';
import { di } from '@/core/di/container';
import type { Listing } from '@/domain/catalog/entities/Listing';

type Props = {
  listing: Listing;
  onPress: () => void;
  favorite?: boolean;
  onToggleFavorite?: () => Promise<void>;
};

export function ListingCard({ listing, onPress, favorite, onToggleFavorite }: Props) {
  const { colors } = useTheme();
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState(false);
  const path = listing.images[0];

  useEffect(() => {
    let active = true;
    setImageUrl('');
    setImageError(false);
    if (path) {
      di.getListingImageUrlUseCase.execute(path)
        .then((url) => { if (active) setImageUrl(url); })
        .catch(() => { if (active) setImageError(true); });
    }
    return () => { active = false; };
  }, [path]);

  const toggleFavorite = async () => {
    if (!onToggleFavorite || saving) return;
    setSaving(true);
    setActionError(false);
    try {
      await onToggleFavorite();
    } catch {
      setActionError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
      <Pressable accessibilityRole="link" accessibilityLabel={`Xem ${listing.title}`} onPress={onPress} style={({ pressed, hovered }) => pressed || hovered ? { backgroundColor: colors.background } : undefined}>
        <View style={[styles.imageWrap, { backgroundColor: colors.surfaceVariant }]}>
          {imageUrl && !imageError ? (
            <Image source={imageUrl} contentFit="cover" recyclingKey={path} onError={() => setImageError(true)} style={StyleSheet.absoluteFill} />
          ) : (
            <ImageOff size={24} color={colors.onSurfaceVariant} />
          )}
        </View>
        <View style={styles.content}>
          <Text variant="labelSmall" style={[styles.condition, { color: colors.onSecondaryContainer, backgroundColor: colors.secondaryContainer }]}>{conditionLabel(listing.condition)}</Text>
          <Text variant="titleSmall" numberOfLines={2} style={styles.title}>{listing.title}</Text>
          <Text variant="titleMedium" style={[styles.price, { color: colors.onSurface }]}>{listing.price.toLocaleString('vi-VN')} ₫</Text>
          <View style={styles.city}>
            <MapPin size={13} color={colors.onSurfaceVariant} />
            <Text variant="bodySmall" numberOfLines={1} style={{ color: colors.onSurfaceVariant, flexShrink: 1 }}>{listing.city}</Text>
          </View>
        </View>
      </Pressable>
      {onToggleFavorite && (
        <Pressable accessibilityRole="button" accessibilityLabel={favorite ? 'Bỏ yêu thích' : 'Lưu yêu thích'} accessibilityState={{ disabled: saving, selected: favorite }} disabled={saving} onPress={toggleFavorite}
          style={({ pressed }) => [styles.favorite, { backgroundColor: colors.surface, opacity: pressed || saving ? 0.7 : 1 }]}>
          <Heart color={favorite ? colors.primary : colors.onSurface} fill={favorite ? colors.primary : 'none'} size={19} />
        </Pressable>
      )}
      {actionError && <Text variant="bodySmall" accessibilityLiveRegion="polite" style={[styles.actionError, { color: colors.error }]}>Không thể cập nhật yêu thích. Hãy thử lại.</Text>}
    </View>
  );
}

export function conditionLabel(condition: Listing['condition']) {
  return ({ new: 'Mới', like_new: 'Như mới', good: 'Tốt', fair: 'Khá', poor: 'Đã qua sử dụng' })[condition];
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', flex: 1 },
  imageWrap: { alignItems: 'center', aspectRatio: 1, justifyContent: 'center', overflow: 'hidden' },
  favorite: { alignItems: 'center', borderRadius: 22, height: 44, justifyContent: 'center', position: 'absolute', right: 8, top: 8, width: 44 },
  content: { gap: 6, padding: 12 },
  condition: { alignSelf: 'flex-start', borderRadius: 999, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 3 },
  title: { fontWeight: '700', minHeight: 40 },
  price: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  city: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  actionError: { paddingHorizontal: 12, paddingBottom: 12 },
});

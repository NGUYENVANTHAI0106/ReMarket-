import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { di } from '@/core/di/container';

type ListingThumbnailProps = {
  storagePath?: string;
  size?: number;
};

export function ListingThumbnail({ storagePath, size = 88 }: ListingThumbnailProps) {
  const [uri, setUri] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setUri('');
    setError('');
    if (!storagePath) return () => { active = false; };

    di.getListingImageUrlUseCase.execute(storagePath)
      .then((url) => { if (active) setUri(url); })
      .catch((caught) => {
        if (active) setError(caught instanceof Error ? caught.message : 'Không thể tải ảnh');
      });
    return () => { active = false; };
  }, [storagePath]);

  return (
    <View style={[styles.frame, { width: size, height: size, borderRadius: Math.min(size * 0.12, 10) }]}>
      {uri && !error ? (
        <Image
          accessibilityLabel="Ảnh sản phẩm"
          source={{ uri }}
          resizeMode="cover"
          style={{ width: size, height: size, borderRadius: Math.min(size * 0.12, 10) }}
          onError={() => setError('Không thể tải ảnh')}
        />
      ) : (
        <Text variant="labelSmall" numberOfLines={2} style={styles.placeholder}>
          {error ? 'Không tải được ảnh' : 'Chưa có ảnh'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    backgroundColor: '#eceff1',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  placeholder: { color: '#5f6368', padding: 6, textAlign: 'center' },
});

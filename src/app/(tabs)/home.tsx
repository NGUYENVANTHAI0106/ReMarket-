import { useCallback, useEffect, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { ActivityIndicator, Button, Chip, HelperText, SegmentedButtons, Text, TextInput, useTheme } from 'react-native-paper';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { di } from '@/core/di/container';
import type { Category, Listing, ListingQuery } from '@/domain/catalog/entities/Listing';
import { MarketplaceHeader } from '@/presentation/components/MarketplaceHeader';
import { ListingCard, conditionLabel } from '@/presentation/components/ListingCard';

import { useAuth } from '@/presentation/hooks/useAuth';

const pageSize = 20;
const conditions: Listing['condition'][] = ['new', 'like_new', 'good', 'fair', 'poor'];
const sorts = [
  { value: 'newest', label: 'Mới nhất' },
  { value: 'price_asc', label: 'Giá tăng' },
  { value: 'price_desc', label: 'Giá giảm' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const desktop = width >= 1024;
  const columns = desktop ? 4 : width >= 768 ? 3 : 2;
  const [keyword, setKeyword] = useState(q ?? '');
  const [query, setQuery] = useState<ListingQuery>({ keyword: q, page: 1, pageSize, sort: 'newest' });
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState(false);
  const [categoryRetry, setCategoryRetry] = useState(0);
  const [items, setItems] = useState<Listing[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [priceError, setPriceError] = useState('');
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState<Set<string> | null>(null);
  const userId = user?.id;

  useFocusEffect(useCallback(() => {
    let active = true;
    setSavedIds(null);
    if (userId) {
      di.getFavoritesUseCase.execute()
        .then((saved) => { if (active) setSavedIds(new Set(saved.map(({ id }) => id))); })
        .catch(() => { if (active) setSavedIds(null); });
    }
    return () => { active = false; };
  }, [userId]));

  useEffect(() => {
    if (q === undefined) return;
    setKeyword(q);
    setQuery((previous) => ({ ...previous, keyword: q, page: 1 }));
  }, [q]);

  useEffect(() => {
    let active = true;
    setCategoryError(false);
    di.listCategoriesUseCase.execute()
      .then((result) => { if (active) setCategories(result); })
      .catch(() => { if (active) setCategoryError(true); });
    return () => { active = false; };
  }, [categoryRetry]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    if (query.page === 1) {
      setItems([]);
      setHasMore(false);
    }

    di.searchListingsUseCase.execute(query)
      .then((result) => {
        if (!active) return;
        setItems((previous) => query.page === 1 ? result.items : [
          ...previous,
          ...result.items.filter((item) => !previous.some(({ id }) => id === item.id)),
        ]);
        setHasMore(result.hasMore);
      })
      .catch(() => { if (active) setError('Không thể tải tin. Vui lòng thử lại.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query]);

  const updateFilters = (patch: Partial<ListingQuery>) => {
    setQuery((previous) => ({ ...previous, ...patch, page: 1 }));
  };

  const applyPrice = () => {
    const minPrice = min.trim() ? Number(min) : undefined;
    const maxPrice = max.trim() ? Number(max) : undefined;
    if ([min, max].some((value) => value.trim() && !/^\d+$/.test(value.trim())) ||
      [minPrice, maxPrice].some((value) => value !== undefined && !Number.isSafeInteger(value)) ||
      (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)) {
      setPriceError('Nhập giá bằng số nguyên. Giá tối đa phải từ giá tối thiểu trở lên.');
      return;
    }
    setPriceError('');
    updateFilters({ minPrice, maxPrice });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MarketplaceHeader searchValue={keyword} onSearchChange={setKeyword} onSearchSubmit={() => updateFilters({ keyword: keyword.trim() })} />
      <FlatList
        key={columns}
        data={items}
        keyExtractor={(item) => item.id}
        numColumns={columns}
        columnWrapperStyle={{ gap: desktop ? 24 : 12 }}
        contentContainerStyle={[styles.container, desktop && { padding: 32 }]}
        renderItem={({ item }) => (
          <View style={{ width: `${100 / columns}%`, flex: 1, maxWidth: `${100 / columns}%`, minWidth: 0 }}>
            <ListingCard listing={item} favorite={savedIds?.has(item.id)} onToggleFavorite={!user || savedIds ? async () => {
              if (!user) {
                router.navigate('/auth/sign-in');
                return;
              }
              const saved = await di.toggleFavoriteUseCase.execute(item.id);
              setSavedIds((previous) => {
                if (!previous) return previous;
                const next = new Set(previous);
                if (saved) next.add(item.id);
                else next.delete(item.id);
                return next;
              });
            } : undefined} onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.id } })} />
          </View>
        )}
        ListHeaderComponent={(
          <View style={styles.header}>
            <View style={[styles.hero, desktop && styles.heroDesktop, { backgroundColor: colors.primaryContainer }]}>
              <Text accessibilityRole="header" style={[styles.heroTitle, desktop && styles.heroTitleDesktop, { color: colors.onSurface }]}>
                Đồ tốt, <Text style={{ color: colors.primary }}>thêm một vòng đời.</Text>
              </Text>
              <Text variant="bodyLarge" style={{ color: colors.onSurfaceVariant }}>Khám phá đồ đã qua sử dụng từ cộng đồng ReMarket.</Text>
              <View style={[styles.searchPanel, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
                <TextInput label="Bạn đang tìm món gì?" mode="outlined" value={keyword} onChangeText={setKeyword} onSubmitEditing={() => updateFilters({ keyword: keyword.trim() })} returnKeyType="search" style={{ flex: 1 }} />
                <Button mode="contained" onPress={() => updateFilters({ keyword: keyword.trim() })} style={styles.heroAction} contentStyle={{ minHeight: 44 }}>Tìm</Button>
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.inline}>
              <Chip mode="outlined" selected={!query.categoryId} onPress={() => updateFilters({ categoryId: undefined })}>Tất cả</Chip>
              {categories.map((category) => (
                <Chip key={category.id} mode="outlined" selected={query.categoryId === category.id} onPress={() => updateFilters({ categoryId: category.id })}>{category.name}</Chip>
              ))}
            </ScrollView>
            {categoryError && <Button onPress={() => setCategoryRetry((value) => value + 1)}>Tải lại danh mục</Button>}
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" variant="headlineSmall" style={styles.sectionTitle}>{query.keyword ? 'Kết quả tìm kiếm' : 'Khám phá hôm nay'}</Text>
              <Button mode="outlined" icon="tune" onPress={() => setShowFilters(!showFilters)} accessibilityState={{ expanded: showFilters }}>Bộ lọc</Button>
            </View>
            {showFilters && (
              <View style={[styles.filters, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
                <Text variant="titleSmall">Tình trạng</Text>
                <View style={styles.inline}>
                  {conditions.map((condition) => (
                    <Chip key={condition} selected={query.condition === condition} onPress={() => updateFilters({ condition: query.condition === condition ? undefined : condition })}>{conditionLabel(condition)}</Chip>
                  ))}
                </View>
                <Text variant="titleSmall">Khoảng giá (₫)</Text>
                <View style={styles.inline}>
                  <TextInput mode="outlined" style={styles.priceInput} label="Từ" accessibilityLabel="Từ" keyboardType="number-pad" value={min} onChangeText={setMin} error={Boolean(priceError)} />
                  <TextInput mode="outlined" style={styles.priceInput} label="Đến" accessibilityLabel="Đến" keyboardType="number-pad" value={max} onChangeText={setMax} error={Boolean(priceError)} />
                </View>
                {priceError && <HelperText type="error" visible>{priceError}</HelperText>}
                <View style={styles.inline}>
                  <Button mode="contained" onPress={applyPrice}>Áp dụng giá</Button>
                  <Button onPress={() => {
                    setMin('');
                    setMax('');
                    setPriceError('');
                    updateFilters({ categoryId: undefined, condition: undefined, minPrice: undefined, maxPrice: undefined, sort: 'newest' });
                  }}>Xóa bộ lọc</Button>
                </View>
                <SegmentedButtons value={query.sort ?? 'newest'} buttons={sorts} onValueChange={(sort) => updateFilters({ sort: sort as ListingQuery['sort'] })} />
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={!loading && !error ? (
          <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.outlineVariant }]}>
            <Text variant="titleMedium">Không tìm thấy tin phù hợp</Text>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>Thử từ khóa khác hoặc thay đổi bộ lọc.</Text>
          </View>
        ) : undefined}
        ListFooterComponent={(
          <View style={styles.footer}>
            {loading && <ActivityIndicator accessibilityLabel="Đang tải tin" />}
            {!!error && <><Text accessibilityLiveRegion="polite" style={{ color: colors.error }}>{error}</Text><Button onPress={() => setQuery({ ...query })}>Thử lại</Button></>}
            {!loading && !error && hasMore && <Button mode="outlined" onPress={() => setQuery({ ...query, page: query.page + 1 })}>Xem thêm</Button>}
          </View>
        )}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignSelf: 'center', maxWidth: 1440, padding: 16, width: '100%', gap: 16 },
  header: { gap: 20 },
  hero: { borderRadius: 16, padding: 24, gap: 12 },
  heroDesktop: { paddingHorizontal: 48, paddingVertical: 40 },
  heroTitle: { fontSize: 32, lineHeight: 40, fontWeight: '800', letterSpacing: -0.8 },
  heroTitleDesktop: { fontSize: 48, lineHeight: 56, letterSpacing: -1.4 },
  searchPanel: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, borderWidth: 1, padding: 12, marginTop: 8 },
  heroAction: { borderRadius: 8 },
  inline: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontWeight: '800', flexShrink: 1 },
  filters: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 12 },
  priceInput: { flex: 1, minWidth: 96 },
  empty: { borderRadius: 12, borderWidth: 1, padding: 24, gap: 8 },
  footer: { alignItems: 'center', gap: 12, paddingVertical: 16 },
});

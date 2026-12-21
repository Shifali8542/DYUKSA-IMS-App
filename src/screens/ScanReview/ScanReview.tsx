import React, { useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { usePermissions } from '../../hooks/usePermissions';
import { useScanReview } from './hooks/useScanReview';
import { toScanProductDraft } from '../../utils/scanDraft';
import Loader from '../../components/Loader/Loader';
import EmptyState from '../../components/EmptyState/EmptyState';
import ErrorState from '../../components/ErrorState/ErrorState';
import ReviewItemCard from './components/ReviewItemCard';
import ProductPickerModal from './components/ProductPickerModal';
import type { MainStackParamList, ReviewQueueItem } from '../../types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

export default function ScanReviewScreen() {
  const { colors, spacing } = useTheme();
  const nav = useNavigation<Nav>();
  const { canCreateProducts } = usePermissions();
  const { items, loading, refreshing, error, resolvingId, refresh, resolve } = useScanReview();
  const [pickingFor, setPickingFor] = useState<ReviewQueueItem | null>(null);

  function createProductFrom(item: ReviewQueueItem) {
    nav.navigate('ScanProductForm', { scanDraft: { ...toScanProductDraft(item.scan_request), reviewId: item.id } });
  }

  if (loading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <FlatList
        data={items}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: spacing.base, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} />}
        ListEmptyComponent={<EmptyState icon="✅" title="Nothing to review" description="All scans have been resolved." />}
        renderItem={({ item }) => (
          <ReviewItemCard
            item={item}
            busy={resolvingId === item.id}
            canCreateProduct={canCreateProducts}
            onConfirm={() => resolve(item.id, { confirm: true })}
            onPickProduct={() => setPickingFor(item)}
            onCorrect={(code) => resolve(item.id, { corrected_identifier: code })}
            onCreateProduct={() => createProductFrom(item)}
          />
        )}
      />
      <ProductPickerModal
        visible={!!pickingFor}
        onClose={() => setPickingFor(null)}
        onSelect={async (product) => {
          const target = pickingFor;
          setPickingFor(null);
          if (target) await resolve(target.id, { product_id: product.id });
        }}
      />
    </SafeAreaView>
  );
}
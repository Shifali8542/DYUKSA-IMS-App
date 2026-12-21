import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ScanningApi } from '../../../api/api';
import { parseBackendError } from '../../../utils/parseError';
import type { ReviewQueueItem, ResolveReviewPayload } from '../../../types';

export function useScanReview() {
  const [items, setItems]           = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<number | null>(null);

  const fetchQueue = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      setItems(await ScanningApi.listReviewQueue());
    } catch (e: any) {
      setError(parseBackendError(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchQueue(); }, [fetchQueue]));

  // Send exactly ONE of: { confirm } | { product_id } | { corrected_identifier }
  async function resolve(reviewId: number, payload: ResolveReviewPayload): Promise<boolean> {
    setResolvingId(reviewId);
    try {
      await ScanningApi.resolveReview(reviewId, payload);
      setItems((prev) => prev.filter((i) => i.id !== reviewId));
      return true;
    } catch (e: any) {
      Alert.alert('Error', parseBackendError(e));
      return false;
    } finally {
      setResolvingId(null);
    }
  }

  return { items, loading, refreshing, error, resolvingId, refresh: () => fetchQueue(true), resolve };
}
import { useState, useEffect } from 'react';
import { ProductApi } from '../../../api/api';
import { SCAN_CONFIG } from '../../../constants';
import type { Product } from '../../../types';

/** Debounced catalogue search for the "pick a product" step of a review. */
export function useProductSearch(active: boolean) {
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await ProductApi.getProducts({ search: search.trim() || undefined, is_active: true, page_size: SCAN_CONFIG.PRODUCT_SEARCH_PAGE_SIZE });
        if (!cancelled) setResults(res.results ?? []);
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, SCAN_CONFIG.PRODUCT_SEARCH_DEBOUNCE_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [active, search]);

  return { search, setSearch, results, loading };
}
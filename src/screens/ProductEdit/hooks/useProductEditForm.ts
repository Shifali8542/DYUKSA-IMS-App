import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { BrandApi, CategoryApi, ProductApi, ProductImageApi, UnitApi } from '../../../api/api';
import { parseBackendError } from '../../../utils/parseError';
import { editProgress, findIdByText, productToLabelForm, validateEditForm } from '../../../utils/productEdit';
import type { ScanLabelErrors, ScanLabelForm, ScanLabelKey } from '../../../utils/scanOnboarding';
import type { Brand, Category, Product, ProductCreatePayload, Unit } from '../../../types';

/** State + save for the edit-product screen: the scan form's 17 fields, filled from the stored product. */
export function useProductEditForm(productId: number) {
  const [product, setProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ScanLabelForm | null>(null);
  const [isBatchTracked, setIsBatchTracked] = useState(false);
  const [errors, setErrors] = useState<ScanLabelErrors>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [images, setImages] = useState<string[]>([]);   // product photos (view only)
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [p, cats, brs, uns, imgs] = await Promise.all([
          ProductApi.getProduct(productId), CategoryApi.getCategories(), BrandApi.getBrands(), UnitApi.getUnits(),
          ProductImageApi.getImages(productId).catch(() => []),
        ]);
        const c = Array.isArray(cats) ? cats : []; const b = Array.isArray(brs) ? brs : []; const u = Array.isArray(uns) ? uns : [];
        setProduct(p); setCategories(c); setBrands(b); setUnits(u);
        setImages((Array.isArray(imgs) ? imgs : []).map((i) => i.image_url).filter(Boolean));
        setForm(productToLabelForm(p, c, b, u));
        setIsBatchTracked(!!p.is_batch_tracked);
      } catch (e: any) {
        Alert.alert('Error', parseBackendError(e));
      } finally {
        setLoading(false);
      }
    })();
  }, [productId]);

  const setField = useCallback(<K extends ScanLabelKey>(key: K, value: ScanLabelForm[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const toggleBatchTracked = useCallback((v: boolean) => {
    setIsBatchTracked(v);
    setErrors((prev) => ({ ...prev, manufacturing_date: undefined, expiry_date: undefined, batch: undefined }));
  }, []);

  const progress = useMemo(() => (form ? editProgress(form) : { done: 0, total: 0 }), [form]);

  // ── Save ──
  async function handleSave(): Promise<boolean> {
    if (!form) return false;
    const e = validateEditForm(form);
    setErrors(e);
    if (Object.keys(e).length > 0) { Alert.alert('Missing Fields', Object.values(e).filter(Boolean).join('\n')); return false; }

    setSaving(true);
    try {
      // Use the existing record when the typed name matches one, otherwise create it first.
      const catName = form.category.trim(); const unitName = form.unit.trim(); const brandName = form.brand.trim();
      const category = findIdByText(categories, catName) ?? (await CategoryApi.createCategory({ name: catName })).id;
      const unit = findIdByText(units, unitName) ?? (await UnitApi.createUnit({ name: unitName, symbol: unitName })).id;
      const brand = brandName ? (findIdByText(brands, brandName) ?? (await BrandApi.createBrand({ name: brandName })).id) : null;

      // Only what a product stores is sent; cost price, tax, reorder level etc. stay as they are.
      const payload: Partial<ProductCreatePayload> & { is_batch_tracked: boolean } = {
        name: form.product_name.trim(),
        sku: form.sku.trim(),
        category, brand, unit,
        barcode: form.barcode_raw.trim() || form.gtin.trim() || undefined,
        selling_price: form.mrp.trim() || undefined,
        is_batch_tracked: isBatchTracked,
      };
      await ProductApi.updateProduct(productId, payload);

      setSaved(true);
      return true;
    } catch (err: any) {
      Alert.alert('Error', parseBackendError(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return {
    product, form, setField, isBatchTracked, toggleBatchTracked, errors, progress,
    loading, saving, saved, handleSave, images,
  };
}
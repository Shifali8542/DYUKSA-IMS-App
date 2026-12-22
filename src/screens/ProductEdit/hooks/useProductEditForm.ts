import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { BrandApi, CategoryApi, ProductApi, ProductImageApi, UnitApi } from '../../../api/api';
import { parseBackendError } from '../../../utils/parseError';
import { uploadProductImages } from '../../../utils/productImages';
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
  const [savedImages, setSavedImages] = useState<string[]>([]);   // already on the server
  const [newImages, setNewImages] = useState<string[]>([]);       // picked on this device, uploaded on save
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [photoWarning, setPhotoWarning] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [p, cats, brs, uns, imgs] = await Promise.all([
          ProductApi.getProduct(productId), CategoryApi.getCategories(), BrandApi.getBrands(), UnitApi.getUnits(),
          ProductImageApi.getImages(productId).catch(() => []),
        ]);
        const c = Array.isArray(cats) ? cats : []; const b = Array.isArray(brs) ? brs : []; const u = Array.isArray(uns) ? uns : [];
        setProduct(p); setCategories(c); setBrands(b); setUnits(u);
        setSavedImages((Array.isArray(imgs) ? imgs : []).map((i) => i.image_url).filter(Boolean));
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

  // ── Photos ──
  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission Required', 'Camera permission is needed to take photos.'); return; }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!r.canceled && r.assets[0]) setNewImages((prev) => [...prev, r.assets[0].uri]);
  }
  async function pickFromGallery() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 8, quality: 0.7 });
    if (!r.canceled && r.assets.length > 0) setNewImages((prev) => [...prev, ...r.assets.map((a) => a.uri)]);
  }
  const addPhoto = useCallback(() => {
    Alert.alert('Add photo', undefined, [
      { text: 'Take photo', onPress: () => { takePhoto(); } },
      { text: 'Choose from gallery', onPress: () => { pickFromGallery(); } },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }, []);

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

      if (newImages.length > 0) {
        const failed = await uploadProductImages(productId, newImages, savedImages.length === 0);
        if (failed > 0) setPhotoWarning(`${failed} of ${newImages.length} photo(s) could not be uploaded.`);
      }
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
    loading, saving, saved, photoWarning, handleSave,
    images: [...savedImages, ...newImages], addPhoto,
  };
}
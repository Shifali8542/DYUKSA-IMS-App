import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import { ProductApi, BrandApi, ScanningApi } from '../../../api/api';
import { parseBackendError } from '../../../utils/parseError';
import { uploadProductImages } from '../../../utils/productImages';
import {
  buildOnboardLabels, buildProductPayload, defaultBatchTracked, describeOnboardError, draftToLabelForm,
  extractProductId, missingOnboardLabels, requiredProgress, validateLabelForm,
  type ScanLabelErrors, type ScanLabelForm, type ScanLabelKey,
} from '../../../utils/scanOnboarding';
import { SCAN_LABEL_FIELDS } from '../../../constants';
import type { Brand, ScanFormDraft } from '../../../types';

const LABEL_KEYS = new Set<string>(SCAN_LABEL_FIELDS.map((f) => f.key));

/**
 * State + submit for the scan "add product" form (the 17 label fields):
 * load dropdowns → pre-fill from the draft → validate → create product → link scan → POST /scanning/:id/onboard/.
 */
export function useScanProductForm(scanDraft: ScanFormDraft) {
  const { draft, scanId, reviewId, images = [] } = scanDraft;
  const [form, setForm] = useState<ScanLabelForm>(() => draftToLabelForm(draft));
  // "Track expiry & batch (perishable)?" — starts ON when the scan read an expiry date; the user can flip it
  const [isBatchTracked, setIsBatchTracked] = useState<boolean>(() => defaultBatchTracked(draft));
  const [errors, setErrors] = useState<ScanLabelErrors>({});
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Set when the product saved but the dataset call failed — shown in the success alert.
  const [onboardError, setOnboardError] = useState<string | null>(null);
  // Set when the scan photo(s) could not be attached to the product — shown in the success alert.
  const [photoWarning, setPhotoWarning] = useState<string | null>(null);

  // Fields the OCR is least sure about → highlighted (needs_review keys match the label keys)
  const reviewFields = useMemo(
    () => (draft._meta?.needs_review ?? []).filter((k) => LABEL_KEYS.has(k)),
    [scanId],
  );

  // Category and unit are plain text now (backend creates-or-matches them). Only brands are loaded,
  // to link the product to an existing brand of the same name.
  useEffect(() => {
    BrandApi.getBrands()
      .then((brs) => setBrands(Array.isArray(brs) ? brs.filter((b) => b.is_active) : []))
      .catch((e: any) => console.warn('[ScanProductForm] could not load brands:', e?.message))
      .finally(() => setLoading(false));
  }, [scanId]);

  const setField = useCallback(<K extends ScanLabelKey>(key: K, value: ScanLabelForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const progress = useMemo(() => requiredProgress(form, isBatchTracked), [form, isBatchTracked]);

  // Flipping the toggle clears errors of the fields it shows/hides
  const toggleBatchTracked = useCallback((v: boolean) => {
    setIsBatchTracked(v);
    setErrors((prev) => ({ ...prev, manufacturing_date: undefined, expiry_date: undefined, batch: undefined }));
  }, []);

  /**
   * Slow follow-up work after the product is created — runs while the user is already back on the previous screen:
   * attach the scan photo(s), link the scan review, send the labels for the training dataset.
   * Problems are collected and shown in one alert at the end (the product itself is already saved).
   */
  async function finishInBackground(product: any): Promise<void> {
    const problems: string[] = [];
    const newId = extractProductId(product) ?? product.id;
    const snapshotForm = form;
    const snapshotBatch = isBatchTracked;

    if (images.length > 0 && newId) {
      try {
        const failed = await uploadProductImages(newId, images, true);
        if (failed > 0) problems.push(`${failed} of ${images.length} photo(s) could not be attached to the product.`);
      } catch (err: any) {
        problems.push('The photo(s) could not be attached to the product.');
        console.warn('[ScanProductForm] photo upload failed:', err?.message);
      }
    }

    // Opened from an on-device barcode scan: there is no backend scan to link or onboard.
    if (scanId != null) {
      // Close the scan's review item (backend-recommended) — best effort
      try {
        const rid = await ScanningApi.findReviewIdForScan({ id: scanId, review_id: reviewId });
        if (rid) await ScanningApi.resolveReview(rid, { product_id: newId });
      } catch (err: any) {
        console.warn('[ScanProductForm] could not link scan to product:', err?.response?.status, err?.message);
      }

      // Save the final labels + image for the training dataset
      try {
        const productId = extractProductId(product);
        if (productId == null) throw new Error('Could not read the new product id from the create-product response');
        const labels = buildOnboardLabels(snapshotForm, snapshotBatch);
        const blank = missingOnboardLabels(labels);
        if (blank.length) throw new Error(`These fields are required: ${blank.join(', ')}`);
        await ScanningApi.onboardScan(scanId, { product_id: productId, is_batch_tracked: snapshotBatch, labels });
      } catch (err: any) {
        // Log the full 400 body — it names the exact cause (PRODUCT_NOT_FOUND vs "These fields are required: ...")
        console.warn('[ScanProductForm] onboard failed:', err?.response?.status, JSON.stringify(err?.response?.data ?? err?.message));
        problems.push(`The label details could not be sent for training (${describeOnboardError(err)}).`);
      }
    }

    if (problems.length > 0) {
      Alert.alert('Product saved', `The product was created, but:\n\n${problems.join('\n')}`);
    }
  }

  async function handleSave(): Promise<boolean> {
    const e = validateLabelForm(form, isBatchTracked);
    setErrors(e);
    if (Object.keys(e).length > 0) {
      Alert.alert('Missing Fields', Object.values(e).filter(Boolean).join('\n'));
      return false;
    }

    setSaving(true);
    try {
      const product = await ProductApi.createProduct(buildProductPayload(form, brands));

      // The product exists now → show success straight away; photos, scan link and dataset call finish in the background.
      void finishInBackground(product);

      setSaved(true);
      return true;
    } catch (err: any) {
      Alert.alert('Error', parseBackendError(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { form, images, progress, setField, isBatchTracked, toggleBatchTracked, errors, reviewFields, loading, saving, saved, onboardError, photoWarning, handleSave };
}
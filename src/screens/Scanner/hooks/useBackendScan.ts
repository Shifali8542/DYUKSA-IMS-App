import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { CameraView } from 'expo-camera';
import { ScanningApi, ProductApi } from '../../../api/api';
import type { Product, ScanOnboardingDraft, ScanRequest } from '../../../types';
import { parseBackendError } from '../../../utils/parseError';
import { SCAN_CONFIG } from '../../../constants';


const {
  POLL_INTERVAL_MS, POLL_SLOW_INTERVAL_MS, POLL_SLOW_AFTER_MS, POLL_TIMEOUT_MS, POLL_TIMEOUT_PER_EXTRA_PHOTO_MS,
  CAPTURE_QUALITY, CAPTURE_RETRY_DELAY_MS, MAX_SCAN_PHOTOS,
} = SCAN_CONFIG;

export type BackendScanState =
  | { phase: 'idle' }
  | { phase: 'collecting'; photos: string[] }          // multi-angle: user is adding photos before sending
  | { phase: 'capturing' }
  | { phase: 'uploading' }
  | { phase: 'processing'; scanId: number }
  | { phase: 'identified'; scan: ScanRequest; product: Product }
  | { phase: 'possible_match'; scan: ScanRequest; product: Product }
  | { phase: 'new_product'; scan: ScanRequest; draft: ScanOnboardingDraft }
  | { phase: 'needs_review'; scan: ScanRequest }
  | { phase: 'timeout' }
  | { phase: 'error'; message: string };

export function useBackendScan() {
  const [state, setState] = useState<BackendScanState>({ phase: 'idle' });
    const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runRef = useRef(0);
  // Photos of the latest scan — kept after reset() so the add-product form can show them as a preview
  const lastPhotosRef = useRef<string[]>([]);
  const [resolving, setResolving] = useState(false);

  const stopPolling = useCallback(() => {
    runRef.current += 1;
    if (pollRef.current) {
      clearTimeout(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    stopPolling();
    setState({ phase: 'idle' });
  }, [stopPolling]);

  /** Take one photo (retrying once — the camera can briefly refuse right after it opens). Returns its uri. */
  const capture = useCallback(async (camera: CameraView): Promise<string> => {
    let photo;
    try {
      photo = await camera.takePictureAsync({ quality: CAPTURE_QUALITY });
    } catch (captureErr) {
      console.log('[BackendScan] first capture attempt failed, retrying once:', captureErr);
      await new Promise((r) => setTimeout(r, CAPTURE_RETRY_DELAY_MS));
      photo = await camera.takePictureAsync({ quality: CAPTURE_QUALITY });
    }
    if (!photo?.uri) throw new Error('Could not capture a photo.');
    console.log('[BackendScan] captured:', photo.uri);
    return photo.uri;
  }, []);

   /** Upload one or more photos of the same product, then poll until the backend has merged them. */
  const submitPhotos = useCallback(async (uris: string[]) => {
    lastPhotosRef.current = uris;
    try {
      setState({ phase: 'uploading' });
      const stamp = Date.now();
      const { scan_id, status: initialStatus, image_count } = await ScanningApi.startScan(
        uris.map((uri, i) => ({ uri, name: `scan_${stamp}_${i}.jpg`, type: 'image/jpeg' })),
      );
      console.log('[BackendScan] POST /scanning/ → scan_id:', scan_id, 'status:', initialStatus, 'images:', image_count ?? uris.length);

      setState({ phase: 'processing', scanId: scan_id });
      const startedAt = Date.now();
      // every extra photo adds server-side OCR time — give the poll proportionally longer
      const timeoutMs = POLL_TIMEOUT_MS + (uris.length - 1) * POLL_TIMEOUT_PER_EXTRA_PHOTO_MS;
      stopPolling();
      const runId = runRef.current;

      const poll = async () => {
        try {
          const scan = await ScanningApi.getScan(scan_id);
          if (runId !== runRef.current) return;
          console.log('[BackendScan] poll scan_id', scan_id, '→ status:', scan.status, 'matched_product:', scan.matched_product);

          // pending = queued, processing = worker picked it up — both mean "not finished yet"
          if (scan.status === 'pending' || scan.status === 'processing') {
            const elapsed = Date.now() - startedAt;
            if (elapsed > timeoutMs) {
              console.log('[BackendScan] timed out after', timeoutMs, 'ms, scan_id:', scan_id);
              setState({ phase: 'timeout' });
              return;
            }
            pollRef.current = setTimeout(poll, elapsed > POLL_SLOW_AFTER_MS ? POLL_SLOW_INTERVAL_MS : POLL_INTERVAL_MS);
            return;
          }

          // Backend now marks failed jobs as ERROR (terminal) — show an error with retry instead of waiting
          if (scan.status === 'ERROR') {
            setState({ phase: 'error', message: 'The scan could not be processed. Please try again.' });
            return;
          }

          console.log('[BackendScan] outcome:', scan.outcome);
          if (scan.outcome === 'MATCHED' || scan.outcome === 'POSSIBLE_MATCH') {
            if (!scan.matched_product) {
              setState({ phase: 'needs_review', scan });
              return;
            }
            const product = await ProductApi.getProduct(scan.matched_product);
            if (runId !== runRef.current) return;
            setState({ phase: scan.outcome === 'MATCHED' ? 'identified' : 'possible_match', scan, product });
            return;
          }

          if (scan.outcome === 'NEW_PRODUCT') {
            setState({ phase: 'new_product', scan, draft: scan.onboarding_draft ?? {} });
            return;
          }

          // NEEDS_REVIEW (blurry / ambiguous / INVALID_IMAGE) — handled on the review path, not as a failure
          setState({ phase: 'needs_review', scan });
        } catch (e: any) {
          if (runId !== runRef.current) return;
          console.log('[BackendScan] poll error:', e?.message, e?.response?.status, e?.response?.data);
          setState({ phase: 'error', message: parseBackendError(e) });
        }
      };

      pollRef.current = setTimeout(poll, POLL_INTERVAL_MS);
    } catch (e: any) {
      console.log('[BackendScan] upload/capture error:', e?.message, e?.response?.status, e?.response?.data);
      stopPolling();
      setState({ phase: 'error', message: parseBackendError(e) });
    }
  }, [stopPolling]);

  /** Single-photo scan: capture one photo and send it straight away. */
  const scanPhoto = useCallback(async (camera: CameraView) => {
    try {
      console.log('[BackendScan] capturing photo…');
      setState({ phase: 'capturing' });
      const uri = await capture(camera);
      await submitPhotos([uri]);
    } catch (e: any) {
      console.log('[BackendScan] capture error:', e?.message);
      stopPolling();
      setState({ phase: 'error', message: parseBackendError(e) });
    }
  }, [capture, submitPhotos, stopPolling]);

  // ── Multi-angle: collect several photos of one product, then send them together ──
  const startCollecting = useCallback(() => {
    stopPolling();
    setState({ phase: 'collecting', photos: [] });
  }, [stopPolling]);

  const addPhotos = useCallback((uris: string[]) => {
    setState((prev) => (
      prev.phase === 'collecting'
        ? { phase: 'collecting', photos: [...prev.photos, ...uris].slice(0, MAX_SCAN_PHOTOS) }
        : prev
    ));
  }, []);

  const takePhoto = useCallback(async (camera: CameraView) => {
    try {
      addPhotos([await capture(camera)]);
    } catch (e: any) {
      Alert.alert('Error', parseBackendError(e));
    }
  }, [capture, addPhotos]);

  const pickFromGallery = useCallback(async (remaining: number) => {
    if (remaining <= 0) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: CAPTURE_QUALITY,
    });
    if (!res.canceled && res.assets.length > 0) addPhotos(res.assets.map((a) => a.uri));
  }, [addPhotos]);

  const removeLastPhoto = useCallback(() => {
    setState((prev) => (prev.phase === 'collecting' ? { phase: 'collecting', photos: prev.photos.slice(0, -1) } : prev));
  }, []);

  // POSSIBLE_MATCH
  const confirmMatch = useCallback(async (scan: ScanRequest): Promise<boolean> => {
    setResolving(true);
    try {
      const reviewId = await ScanningApi.findReviewIdForScan(scan);
      if (!reviewId) {
        setState({ phase: 'error', message: "Couldn't find the review item for this scan." });
        return false;
      }
      await ScanningApi.resolveReview(reviewId, { confirm: true });
      return true;
    } catch (e: any) {
      setState({ phase: 'error', message: parseBackendError(e) });
      return false;
    } finally {
      setResolving(false);
    }
   }, []);

  const getLastPhotos = useCallback(() => lastPhotosRef.current, []);

  return {
    state, getLastPhotos, scanPhoto, reset, confirmMatch, resolving,
    startCollecting, takePhoto, pickFromGallery, removeLastPhoto, submitPhotos,
  };
}
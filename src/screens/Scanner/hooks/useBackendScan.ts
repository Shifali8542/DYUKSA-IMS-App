import { useCallback, useRef, useState } from 'react';
import type { CameraView } from 'expo-camera';
import { ScanningApi, ProductApi } from '../../../api/api';
import type { Product, ScanRequest } from '../../../types';
import { parseBackendError } from '../../../utils/parseError';

const POLL_INTERVAL_MS = 1000;
const POLL_TIMEOUT_MS = 20000;

export type BackendScanState =
  | { phase: 'idle' }
  | { phase: 'capturing' }
  | { phase: 'uploading' }
  | { phase: 'processing'; scanId: number }
  | { phase: 'identified'; scan: ScanRequest; product: Product }
  | { phase: 'needs_review'; scan: ScanRequest }
  | { phase: 'not_identified'; scan: ScanRequest }
  | { phase: 'timeout' }
  | { phase: 'error'; message: string };

/**
 * Photo-based scan flow backed by /api/v1/scanning/ — capture a frame from the
 * live camera, upload it, poll for the OCR/barcode result, and resolve the
 * matched product. Separate from useScanner's live barcode decode (that one
 * never leaves the device); this one always goes through the backend.
 */
export function useBackendScan() {
  const [state, setState] = useState<BackendScanState>({ phase: 'idle' });
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    stopPolling();
    setState({ phase: 'idle' });
  }, [stopPolling]);

    const scanPhoto = useCallback(async (camera: CameraView) => {
    try {
            console.log('[BackendScan] capturing photo…');
      setState({ phase: 'capturing' });
      // Backend-requested: 0.85–0.9 for this shot — every capture here goes to
      // OCR, and the pipeline can't recover detail a low-quality JPEG already discarded.
      // NOTE: skipProcessing removed — it's a known cause of "Failed to capture image"
      // on several Android/expo-camera combinations.
      let photo;
      try {
        photo = await camera.takePictureAsync({ quality: 0.9 });
      } catch (captureErr) {
        // One-time retry: on some devices the very first capture after live
        // barcode-scanning stops still races the hardware. A short pause
        // and a second attempt usually succeeds without bothering the user.
        console.log('[BackendScan] first capture attempt failed, retrying once:', captureErr);
        await new Promise((r) => setTimeout(r, 300));
        photo = await camera.takePictureAsync({ quality: 0.9 });
      }
      if (!photo?.uri) throw new Error('Could not capture a photo.');
      console.log('[BackendScan] captured:', photo.uri);

      setState({ phase: 'uploading' });
      const { scan_id, status: initialStatus } = await ScanningApi.startScan({
        uri: photo.uri,
        name: `scan_${Date.now()}.jpg`,
        type: 'image/jpeg',
      });
      console.log('[BackendScan] POST /scanning/ → scan_id:', scan_id, 'status:', initialStatus);

      setState({ phase: 'processing', scanId: scan_id });
      const startedAt = Date.now();

      pollRef.current = setInterval(async () => {
        try {
          const scan = await ScanningApi.getScan(scan_id);
          console.log('[BackendScan] poll scan_id', scan_id, '→ status:', scan.status, 'matched_product:', scan.matched_product);

          if (scan.status === 'pending') {
            if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
              console.log('[BackendScan] timed out after', POLL_TIMEOUT_MS, 'ms, scan_id:', scan_id);
              stopPolling();
              setState({ phase: 'timeout' });
            }
            return; // keep polling
          }

          stopPolling();

          if (scan.status === 'IDENTIFIED' || scan.status === 'IDENTIFIED_OCR') {
            if (scan.matched_product) {
              const product = await ProductApi.getProduct(scan.matched_product);
              console.log('[BackendScan] identified product:', product.sku, product.name);
              setState({ phase: 'identified', scan, product });
            } else {
              console.log('[BackendScan] IDENTIFIED status but matched_product is null — treating as not_identified');
              setState({ phase: 'not_identified', scan });
            }
            return;
          }

          if (scan.status === 'MULTIPLE_CODES' || scan.status === 'MULTIPLE_PRODUCTS') {
            console.log('[BackendScan] ambiguous result, needs_review:', scan.needs_review);
            setState({ phase: 'needs_review', scan });
            return;
          }

          // NO_IDENTIFIER | INVALID_IMAGE | ERROR
          console.log('[BackendScan] terminal non-match status:', scan.status);
          setState({ phase: 'not_identified', scan });
        } catch (e: any) {
          console.log('[BackendScan] poll error:', e?.message, e?.response?.status, e?.response?.data);
          stopPolling();
          setState({ phase: 'error', message: parseBackendError(e) });
        }
      }, POLL_INTERVAL_MS);
    } catch (e: any) {
      console.log('[BackendScan] upload/capture error:', e?.message, e?.response?.status, e?.response?.data);
      stopPolling();
      setState({ phase: 'error', message: parseBackendError(e) });
    }
  }, [stopPolling]);

  return { state, scanPhoto, reset };
}
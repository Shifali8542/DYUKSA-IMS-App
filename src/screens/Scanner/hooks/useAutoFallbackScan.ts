import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraView } from 'expo-camera';
import { useScanner } from './useScanner';
import { useBackendScan } from './useBackendScan';

// Industry-standard cascading scan (Scandit / Zebra / Shopify POS all do this):
// 1. Try the fast on-device barcode/QR decode first — free, instant, no network.
// 2. If nothing decodes within this window, assume the code is damaged, absent,
//    or it's a plain label with no barcode — automatically fall back to the
//    backend photo + OCR pipeline (/api/v1/scanning/). No manual switching.
const AUTO_FALLBACK_MS = 2500;

// Backend-confirmed (no server-side rate limit exists yet): enforce a minimum
// gap between AUTOMATIC fallback calls, and stop auto-retrying after a few
// failed attempts so an idle camera doesn't loop forever. Manual "Scan Now"
// always bypasses both — it's an explicit user request, not automatic.
const AUTO_RETRY_COOLDOWN_MS = 4000; // backend asked for 3–5s
const MAX_AUTO_ATTEMPTS = 3;

export type ScanMode = 'live' | 'backend';

/**
 * Orchestrates useScanner (on-device decode) and useBackendScan (photo+OCR),
 * handing off from one to the other automatically. This is the single hook
 * the Scanner screen should use — it owns which mode is active so the screen
 * doesn't need its own toggle/state for that.
 */
export function useAutoFallbackScan(cameraRef: React.RefObject<CameraView | null>, isCameraReady: boolean) {
  const liveScan = useScanner();
  const backendScan = useBackendScan();
  const [mode, setMode] = useState<ScanMode>('live');
  const [autoRetryExhausted, setAutoRetryExhausted] = useState(false);
  const fallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoAttemptsRef = useRef(0);
  const lastAutoTriggerAtRef = useRef(0);
  // Mirrors the isCameraReady prop into a ref so timers scheduled earlier
  // still see the latest value when they fire (closures would otherwise
  // capture the stale "not ready" reading from when they were scheduled).
  const isCameraReadyRef = useRef(isCameraReady);
  useEffect(() => { isCameraReadyRef.current = isCameraReady; }, [isCameraReady]);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const triggerBackendScan = useCallback(() => {
    if (!cameraRef.current || !isCameraReadyRef.current) {
      console.log('[AutoFallback] camera not ready yet, skipping this attempt');
      return;
    }
    clearFallbackTimer();
    // Turning off live barcode-scanning (setMode('backend') removes the
    // onBarcodeScanned prop) doesn't take effect in the camera hardware
    // until the next render. Calling takePictureAsync in the same tick
    // means the camera is still mid-barcode-scan when the photo request
    // arrives — a known expo-camera conflict that throws
    // "Failed to capture image". A short pause lets the switch land first.
    setMode('backend');
    setTimeout(() => {
      if (cameraRef.current) {
        backendScan.scanPhoto(cameraRef.current);
      }
    }, 300);
  }, [cameraRef, backendScan, clearFallbackTimer]);

  const armFallbackTimer = useCallback(() => {
    clearFallbackTimer();

    if (autoAttemptsRef.current >= MAX_AUTO_ATTEMPTS) {
      console.log('[AutoFallback] hit max auto attempts (', MAX_AUTO_ATTEMPTS, ') — waiting for manual "Scan Now"');
      setAutoRetryExhausted(true);
      return;
    }

    // First attempt waits AUTO_FALLBACK_MS. Later attempts also respect the
    // backend-requested cooldown since the last automatic call.
    const sinceLastAuto = lastAutoTriggerAtRef.current ? Date.now() - lastAutoTriggerAtRef.current : null;
    const delay = sinceLastAuto != null
      ? Math.max(AUTO_FALLBACK_MS, AUTO_RETRY_COOLDOWN_MS - sinceLastAuto)
      : AUTO_FALLBACK_MS;

    fallbackTimerRef.current = setTimeout(() => {
      if (!isCameraReadyRef.current) {
        // Camera still initializing (slow device) — retry shortly without
        // burning one of the 3 auto-attempts, since this isn't a real failure.
        console.log('[AutoFallback] camera still not ready — retrying shortly, not counted as an attempt');
        armFallbackTimer();
        return;
      }
      autoAttemptsRef.current += 1;
      lastAutoTriggerAtRef.current = Date.now();
      console.log('[AutoFallback] auto attempt', autoAttemptsRef.current, 'of', MAX_AUTO_ATTEMPTS, '— no barcode detected, falling back to photo scan');
      triggerBackendScan();
    }, delay);
  }, [clearFallbackTimer, triggerBackendScan]);
  // Arm the fallback timer whenever we're freshly idle on the live side.
  useEffect(() => {
    if (mode === 'live' && liveScan.result.status === 'idle') {
      armFallbackTimer();
    }
    return clearFallbackTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, liveScan.result.status]);

  // The on-device decoder clearly read *something* (even if it's not in the
  // catalogue) — that's a definitive identifier, OCR wouldn't help. Cancel the fallback.
  useEffect(() => {
    if (liveScan.result.status !== 'idle') {
      clearFallbackTimer();
    }
  }, [liveScan.result.status, clearFallbackTimer]);

  const reset = useCallback(() => {
    clearFallbackTimer();
    liveScan.resetScan();
    backendScan.reset();
    setMode('live');
    // A fresh user-initiated cycle gets a fresh auto-retry budget.
    autoAttemptsRef.current = 0;
    lastAutoTriggerAtRef.current = 0;
    setAutoRetryExhausted(false);
  }, [liveScan, backendScan, clearFallbackTimer]);

  // Manual override — always allowed, bypasses both the cooldown and the
  // attempt cap, since it's an explicit user request rather than an automatic retry.
  const scanNow = useCallback(() => {
    triggerBackendScan();
  }, [triggerBackendScan]);

  return { mode, liveScan, backendScan, reset, scanNow, autoRetryExhausted };
}
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraView } from 'expo-camera';
import { useScanner } from './useScanner';
import { useBackendScan } from './useBackendScan';
import { SCAN_CONFIG } from '../../../constants';


const { AUTO_FALLBACK_ENABLED, AUTO_FALLBACK_MS, AUTO_RETRY_COOLDOWN_MS, MAX_AUTO_ATTEMPTS, CAMERA_SWITCH_DELAY_MS } = SCAN_CONFIG;

export type ScanMode = 'live' | 'backend';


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
    setMode('backend');
    setTimeout(() => {
      if (cameraRef.current) {
        backendScan.scanPhoto(cameraRef.current);
      }
    }, CAMERA_SWITCH_DELAY_MS);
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
    if (AUTO_FALLBACK_ENABLED && mode === 'live' && liveScan.result.status === 'idle') {
      armFallbackTimer();
    }
    return clearFallbackTimer;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, liveScan.result.status]);

  // The on-device decoder clearly read *something* (even if it's not in the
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
    autoAttemptsRef.current = 0;
    lastAutoTriggerAtRef.current = 0;
    setAutoRetryExhausted(false);
  }, [liveScan, backendScan, clearFallbackTimer]);

  // Manual override — always allowed, bypasses both the cooldown and the
  // attempt cap, since it's an explicit user request rather than an automatic retry.
  const scanNow = useCallback(() => {
    triggerBackendScan();
  }, [triggerBackendScan]);

  // Multi-angle scan: stop the auto-fallback and let the user collect several photos first.
  const startMultiPhoto = useCallback(() => {
    clearFallbackTimer();
    setMode('backend');
    backendScan.startCollecting();
   }, [backendScan, clearFallbackTimer]);

  return { mode, liveScan, backendScan, reset, scanNow, startMultiPhoto };
}
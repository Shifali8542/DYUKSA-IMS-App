import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { Animated, PanResponder, View, type GestureResponderEvent } from 'react-native';

export interface ZoomableImageHandle {
  /** Multiply the current zoom (e.g. 1.6 = zoom in, 1/1.6 = zoom out). Back to 1× resets the position. */
  zoomBy: (factor: number) => void;
  reset: () => void;
}

interface Props {
  uri: string;
  width: number;
  height: number;
  /** Called with true when the image becomes zoomed in, false when it is back to normal size. */
  onZoomChange?: (zoomed: boolean) => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const DOUBLE_TAP_SCALE = 2.5;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const touchDistance = (t: GestureResponderEvent['nativeEvent']['touches']) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);

/**
 * Photo with pinch-to-zoom, drag-when-zoomed and double-tap-to-zoom, in plain React Native (no extra library),
 * so it behaves the same on Android and iOS. Zoom buttons can drive it through the ref.
 */
const ZoomableImage = forwardRef<ZoomableImageHandle, Props>(({ uri, width, height, onZoomChange }, ref) => {
  const scaleV = useRef(new Animated.Value(1)).current;
  const txV = useRef(new Animated.Value(0)).current;
  const tyV = useRef(new Animated.Value(0)).current;
  const s = useRef({
    scale: 1, tx: 0, ty: 0, zoomed: false,
    pinching: false, startDist: 0, startScale: 1,
    baseTx: 0, baseTy: 0, baseDx: 0, baseDy: 0,
    lastTap: 0, multi: false, tapX: 0, tapY: 0, tapT: 0,
  }).current;

  /** Keep the picture inside the frame: at scale k it can move (k-1)/2 of its size each way. */
  const limit = (scale: number, tx: number, ty: number) => ({
    tx: clamp(tx, -(width * (scale - 1)) / 2, (width * (scale - 1)) / 2),
    ty: clamp(ty, -(height * (scale - 1)) / 2, (height * (scale - 1)) / 2),
  });

  function apply(scale: number, tx: number, ty: number, animated: boolean) {
    const p = scale <= MIN_SCALE + 0.01 ? { tx: 0, ty: 0 } : limit(scale, tx, ty);
    s.scale = scale; s.tx = p.tx; s.ty = p.ty;
    if (animated) {
      Animated.parallel([
        Animated.timing(scaleV, { toValue: scale, duration: 180, useNativeDriver: true }),
        Animated.timing(txV, { toValue: p.tx, duration: 180, useNativeDriver: true }),
        Animated.timing(tyV, { toValue: p.ty, duration: 180, useNativeDriver: true }),
      ]).start();
    } else {
      scaleV.setValue(scale); txV.setValue(p.tx); tyV.setValue(p.ty);
    }
    const zoomed = scale > MIN_SCALE + 0.01;
    if (zoomed !== s.zoomed) { s.zoomed = zoomed; onZoomChange?.(zoomed); }
  }

  const reset = () => apply(1, 0, 0, true);
  const zoomBy = (factor: number) => {
    const next = clamp(s.scale * factor, MIN_SCALE, MAX_SCALE);
    if (next <= MIN_SCALE + 0.05) reset(); else apply(next, s.tx, s.ty, true);
  };
  useImperativeHandle(ref, () => ({ zoomBy, reset }));

  const pan = useRef(PanResponder.create({
    // Two fingers = pinch; one finger only drags once zoomed (at 1× the parent pager keeps its swipe).
    onStartShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2 || s.scale > MIN_SCALE + 0.01,
    onMoveShouldSetPanResponder: (e) => e.nativeEvent.touches.length >= 2 || s.scale > MIN_SCALE + 0.01,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      s.pinching = false; s.baseTx = s.tx; s.baseTy = s.ty; s.baseDx = 0; s.baseDy = 0;
    },
    onPanResponderMove: (e, g) => {
      const t = e.nativeEvent.touches;
      if (t.length >= 2) {
        if (!s.pinching) { s.pinching = true; s.startDist = touchDistance(t) || 1; s.startScale = s.scale; }
        apply(clamp(s.startScale * (touchDistance(t) / s.startDist), MIN_SCALE, MAX_SCALE), s.tx, s.ty, false);
      } else if (s.scale > MIN_SCALE + 0.01) {
        if (s.pinching) { s.pinching = false; s.baseTx = s.tx; s.baseTy = s.ty; s.baseDx = g.dx; s.baseDy = g.dy; }
        apply(s.scale, s.baseTx + (g.dx - s.baseDx), s.baseTy + (g.dy - s.baseDy), false);
      }
    },
    onPanResponderRelease: () => { s.pinching = false; if (s.scale < MIN_SCALE + 0.05) reset(); },
    onPanResponderTerminate: () => { s.pinching = false; },
  })).current;

  // Double tap (works without taking over the touch, so swiping still works at 1×)
  const onTouchStart = (e: GestureResponderEvent) => {
    const n = e.nativeEvent;
    if (n.touches.length > 1) s.multi = true;
    if (n.touches.length === 1) { s.tapX = n.pageX; s.tapY = n.pageY; s.tapT = Date.now(); }
  };
  const onTouchEnd = (e: GestureResponderEvent) => {
    const n = e.nativeEvent;
    if (n.touches.length > 0) return;
    const wasTap = !s.multi && Date.now() - s.tapT < 250 && Math.hypot(n.pageX - s.tapX, n.pageY - s.tapY) < 12;
    s.multi = false;
    if (!wasTap) return;
    const now = Date.now();
    if (now - s.lastTap < 300) { s.lastTap = 0; if (s.scale > MIN_SCALE + 0.01) reset(); else apply(DOUBLE_TAP_SCALE, 0, 0, true); }
    else s.lastTap = now;
  };

  return (
    <View style={{ width, height, overflow: 'hidden' }} {...pan.panHandlers} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <Animated.Image
        source={{ uri }}
        resizeMode="contain"
        style={{ width, height, transform: [{ translateX: txV }, { translateY: tyV }, { scale: scaleV }] }}
      />
    </View>
  );
});

export default ZoomableImage;
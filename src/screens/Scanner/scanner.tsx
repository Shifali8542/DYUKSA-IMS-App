import React, { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { styles } from './scanner.styles';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView } from 'expo-camera';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { usePermissions } from '../../hooks/usePermissions';
import { useAutoFallbackScan } from './hooks/useAutoFallbackScan';
import Button from '../../components/Button/Button';
import { SCAN_STATUS_LABEL } from '../../constants';
import type { MainStackParamList } from '../../types';

type Props = NativeStackScreenProps<MainStackParamList, 'Scanner'>;

export default function ScannerScreen({ navigation }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const { canCreateProducts } = usePermissions();
   const cameraRef = useRef<CameraView>(null);
  // expo-camera fires this once the native camera session is actually ready —
  // calling takePictureAsync before this can throw "Failed to capture image".
  const [cameraReady, setCameraReady] = useState(false);
  const { mode, liveScan, backendScan, reset, scanNow, autoRetryExhausted } = useAutoFallbackScan(cameraRef, cameraReady);
  const { permission, requestPermission, result, torch, toggleTorch, handleBarCodeScanned } = liveScan;

  // ── Permission not granted yet ──
  if (!permission) {
    return (
      <View style={[styles.permBox, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.permBox, { backgroundColor: colors.background }]}>
        <Text style={{ fontSize: 48, marginBottom: spacing.lg }}>📷</Text>
        <Text style={{ color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: fontWeight.bold, textAlign: 'center', marginBottom: spacing.sm }}>
          Camera Permission Required
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, textAlign: 'center', marginBottom: spacing.xl, paddingHorizontal: spacing.xl }}>
          To scan barcodes, please allow camera access for DYUKSA IMS.
        </Text>
        <Button title="Allow Camera Access" onPress={requestPermission} size="lg" />
      </View>
    );
  }

  // ── Scan result overlay (on-device live decode) ──
  function ResultOverlay() {
    if (result.status === 'idle') return null;

    if (result.status === 'searching') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg, alignItems: 'center' }]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: spacing.sm }}>
            Searching: {result.barcode}
          </Text>
        </View>
      );
    }

    if (result.status === 'found') {
      const p = result.product;
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.primary, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
            PRODUCT FOUND
          </Text>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: fontWeight.bold }}>
            {p.name}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
            SKU: {p.sku}  {p.barcode ? `• Barcode: ${p.barcode}` : ''}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
            Stock: {p.available_stock ?? '—'}  •  Price: ₹{p.selling_price}
          </Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
            <TouchableOpacity
              onPress={() => { reset(); navigation.navigate('ProductDetails', { productId: p.id }); }}
              style={{ flex: 1, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center' }}
            >
              <Text style={{ color: colors.textInverse, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>View Details</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={reset}
              style={{ flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}
            >
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Scan Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (result.status === 'not_found') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.warning, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
            NOT FOUND
          </Text>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
            No product matches this barcode
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
            Barcode: {result.barcode}
          </Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
            {canCreateProducts && (
              <TouchableOpacity
                onPress={() => { reset(); navigation.navigate('ProductForm', { barcode: result.barcode }); }}
                style={{ flex: 1, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center' }}
              >
                <Text style={{ color: colors.textInverse, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Create Product</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={reset}
              style={{ flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}
            >
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Scan Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (result.status === 'error') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.danger, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>
            Error: {result.message}
          </Text>
          <Button title="Try Again" onPress={reset} size="sm" variant="ghost" />
        </View>
      );
    }

    return null;
  }

  // ── Backend photo-scan result overlay (OCR / barcode-from-photo via /api/v1/scanning/) ──
  function BackendScanOverlay() {
    const { state } = backendScan;

    if (state.phase === 'idle') return null;

    if (state.phase === 'capturing' || state.phase === 'uploading' || state.phase === 'processing') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg, alignItems: 'center' }]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: spacing.sm }}>
            {state.phase === 'capturing' ? 'Capturing photo…' : state.phase === 'uploading' ? 'Uploading…' : 'Identifying…'}
          </Text>
        </View>
      );
    }

    if (state.phase === 'identified') {
      const p = state.product;
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.primary, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
            {SCAN_STATUS_LABEL[state.scan.status] ?? 'PRODUCT FOUND'}
          </Text>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: fontWeight.bold }}>
            {p.name}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
            SKU: {p.sku}  {p.barcode ? `• Barcode: ${p.barcode}` : ''}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
            Stock: {p.available_stock ?? '—'}  •  Price: ₹{p.selling_price}
          </Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
            <TouchableOpacity
              onPress={() => { reset(); navigation.navigate('ProductDetails', { productId: p.id }); }}
              style={{ flex: 1, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center' }}
            >
              <Text style={{ color: colors.textInverse, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>View Details</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={reset}
              style={{ flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}
            >
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Scan Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (state.phase === 'needs_review') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.warning, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
            {SCAN_STATUS_LABEL[state.scan.status] ?? 'NEEDS REVIEW'}
          </Text>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
            Found more than one possible match
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
            It's been sent to the review queue for a manual check.
          </Text>
          <View style={{ marginTop: spacing.lg }}>
            <Button title="Scan Again" onPress={reset} size="sm" variant="ghost" />
          </View>
        </View>
      );
    }

    if (state.phase === 'not_identified') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.warning, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
            {SCAN_STATUS_LABEL[state.scan.status] ?? 'NOT IDENTIFIED'}
          </Text>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
            Couldn't identify a product from this photo
          </Text>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
            {canCreateProducts && !!state.scan.identifier_value && (
              <TouchableOpacity
                onPress={() => { const barcode = state.scan.identifier_value!; reset(); navigation.navigate('ProductForm', { barcode }); }}
                style={{ flex: 1, backgroundColor: colors.primary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center' }}
              >
                <Text style={{ color: colors.textInverse, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Create Product</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={reset}
              style={{ flex: 1, backgroundColor: colors.surfaceSecondary, borderRadius: borderRadius.md, paddingVertical: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.border }}
            >
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Scan Again</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    if (state.phase === 'timeout') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.danger, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>
            This is taking longer than expected.
          </Text>
          <Button title="Try Again" onPress={reset} size="sm" variant="ghost" />
        </View>
      );
    }

    if (state.phase === 'error') {
      return (
        <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
          <Text style={{ color: colors.danger, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>
            Error: {state.message}
          </Text>
          <Button title="Try Again" onPress={reset} size="sm" variant="ghost" />
        </View>
      );
    }

    return null;
  }

  // ── Main camera view ──
  return (
    <View style={styles.container}>
            <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        onCameraReady={() => setCameraReady(true)}
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr', 'datamatrix', 'pdf417'] }}
        onBarcodeScanned={mode === 'live' && result.status === 'idle' ? handleBarCodeScanned : undefined}
      />

      {/* Overlay */}
      <View style={styles.overlay}>
        {/* Scan area indicator */}
        {mode === 'live' && result.status === 'idle' && (
          <View>
            <View style={styles.scanArea} />
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, textAlign: 'center', marginTop: 16 }}>
              {autoRetryExhausted ? "Tap 'Scan Now' below to try again" : 'Point camera at barcode'}
            </Text>
          </View>
        )}
      </View>

      {/* Top bar */}
      <SafeAreaView style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ padding: 16 }}
        >
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: '600' }}>✕ Close</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={toggleTorch}
          style={{ padding: 16 }}
        >
          <Text style={{ color: '#fff', fontSize: 18 }}>{torch ? '🔦 ON' : '🔦 OFF'}</Text>
        </TouchableOpacity>
      </SafeAreaView>

      {/* Bottom result card */}
      <View style={[styles.bottomBar, { paddingBottom: 40 }]}>
        {mode === 'backend' ? (
          <BackendScanOverlay />
        ) : (
          <>
            <ResultOverlay />
            {/* Optional manual override — skip the auto-fallback wait and scan the photo right now */}
            {result.status === 'idle' && (
              <TouchableOpacity
                onPress={scanNow}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
                  backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: borderRadius.md,
                  paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
                }}
              >
                <Text style={{ fontSize: 18 }}>📷</Text>
                <Text style={{ color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>
                  Scan Now
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </View>
    </View>
  );
}
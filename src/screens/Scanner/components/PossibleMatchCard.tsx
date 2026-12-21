import React from 'react';
import { View, Text } from 'react-native';
import { styles } from '../scanner.styles';
import { useTheme } from '../../../theme/ThemeContext';
import Button from '../../../components/Button/Button';
import type { Product } from '../../../types';

interface Props {
  product: Product;
  resolving: boolean;
  canReject: boolean;       // user may create a product (reject → onboarding)
  onConfirm: () => void;
  onReject: () => void;
  onScanAgain: () => void;
}

/** POSSIBLE_MATCH — backend guessed an existing product by name; user confirms or rejects. */
export default function PossibleMatchCard({ product, resolving, canReject, onConfirm, onReject, onScanAgain }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  return (
    <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
      <Text style={{ color: colors.warning, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
        POSSIBLE MATCH
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm }}>Is this the product?</Text>
      <Text style={{ color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: fontWeight.bold, marginTop: 2 }}>
        {product.name}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
        SKU: {product.sku}  {product.barcode ? `• Barcode: ${product.barcode}` : ''}
      </Text>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
        <Button title="Yes, Confirm" onPress={onConfirm} loading={resolving} style={{ flex: 1 }} />
        {canReject && <Button title="No, New Product" onPress={onReject} variant="outline" disabled={resolving} style={{ flex: 1 }} />}
      </View>
      <View style={{ marginTop: spacing.sm }}>
        <Button title="Scan Again" onPress={onScanAgain} variant="ghost" size="sm" disabled={resolving} />
      </View>
    </View>
  );
}
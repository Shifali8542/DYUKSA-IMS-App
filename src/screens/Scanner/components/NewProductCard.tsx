import React from 'react';
import { View, Text } from 'react-native';
import { styles } from '../scanner.styles';
import { useTheme } from '../../../theme/ThemeContext';
import Button from '../../../components/Button/Button';
import type { ScanOnboardingDraft } from '../../../types';

interface Props {
  draft: ScanOnboardingDraft;
  canCreate: boolean;
  onCreate: () => void;
  onScanAgain: () => void;
}

/** NEW_PRODUCT — nothing in the catalogue matches; open the add-product form pre-filled from the draft. */
export default function NewProductCard({ draft, canCreate, onCreate, onScanAgain }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  return (
    <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
      <Text style={{ color: colors.info, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
        NEW PRODUCT
      </Text>
      <Text style={{ color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
        {draft.product_name || 'This product is not in your catalogue'}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
        {canCreate ? 'We pre-filled the form from the label. Please review it before saving.' : 'You do not have permission to add products.'}
      </Text>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
        {canCreate && <Button title="Create Product" onPress={onCreate} style={{ flex: 1 }} />}
        <Button title="Scan Again" onPress={onScanAgain} variant="outline" style={{ flex: 1 }} />
      </View>
    </View>
  );
}
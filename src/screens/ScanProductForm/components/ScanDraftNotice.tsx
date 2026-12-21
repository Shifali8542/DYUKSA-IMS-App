import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { SCAN_LABEL_FIELDS } from '../../../constants';

interface Props { reviewFields: string[] }

/** Shown on the add-product form when it was pre-filled from a scan. */
export default function ScanDraftNotice({ reviewFields }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const names = reviewFields.map((f) => SCAN_LABEL_FIELDS.find((d) => d.key === f)?.label ?? f);
  return (
    <View style={{ backgroundColor: colors.warningLight, borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.base }}>
      <Text style={{ color: colors.warning, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>
        📷 Pre-filled from your scan
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
        Please check every field and complete the required ones (*) before saving.
        {names.length > 0 ? ` Double-check: ${names.join(', ')}.` : ''}
      </Text>
    </View>
  );
}
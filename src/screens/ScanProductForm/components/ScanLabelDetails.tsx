import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';
import { SCAN_LABEL_DETAIL_FIELDS } from '../../../constants';
import type { ScanOnboardingDraft } from '../../../types';

interface Props { draft: ScanOnboardingDraft }

/** Read-only label details from the scan (pack size, batch, dates). Batch data is a separate model, so it is shown, not saved here. */
export default function ScanLabelDetails({ draft }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const needsReview = draft._meta?.needs_review ?? [];

  const rows = SCAN_LABEL_DETAIL_FIELDS.map(({ key, label }) => {
    let value: string | null | undefined = draft[key];
    if (key === 'pack_size' && !value && draft.net_quantity != null) {
      value = `${draft.net_quantity} ${draft.unit ?? ''}`.trim();
    }
    return { key, label, value };
  }).filter((r) => !!r.value);

  if (rows.length === 0) return null;

  return (
    <Card style={{ marginBottom: spacing.base }}>
      <Text style={{ color: colors.textPrimary, fontSize: fontSize.base, fontWeight: fontWeight.semibold }}>
        📦 Read from the label
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2, marginBottom: spacing.sm }}>
        For your reference. Batch and expiry are added separately, per warehouse.
      </Text>
      {rows.map((r) => (
        <View
          key={r.key}
          style={{
            flexDirection: 'row', justifyContent: 'space-between',
            paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, marginTop: 2,
            borderRadius: borderRadius.sm,
            backgroundColor: needsReview.includes(r.key) ? colors.warningLight : 'transparent',
          }}
        >
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm }}>{r.label}</Text>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.medium }}>{r.value}</Text>
        </View>
      ))}
    </Card>
  );
}
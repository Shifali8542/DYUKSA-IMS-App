import React from 'react';
import { View, Text } from 'react-native';
import { styles } from '../scanner.styles';
import { useTheme } from '../../../theme/ThemeContext';
import Button from '../../../components/Button/Button';
import { SCAN_STATUS_LABEL } from '../../../constants';
import type { ScanRequest } from '../../../types';

interface Props {
  scan: ScanRequest;
  canReview: boolean;
  onOpenReview: () => void;
  onScanAgain: () => void;
}

/** NEEDS_REVIEW (incl. INVALID_IMAGE) — backend couldn't read it confidently; a person resolves it in the review queue. */
export default function NeedsReviewCard({ scan, canReview, onOpenReview, onScanAgain }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  return (
    <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
      <Text style={{ color: colors.warning, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
        {SCAN_STATUS_LABEL[scan.status] ?? 'NEEDS REVIEW'}
      </Text>
      <Text style={{ color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
        We couldn't read this confidently
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
        It's been sent to the review queue for a manual check. A clearer photo may also help.
      </Text>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
        {canReview && <Button title="Open Review Queue" onPress={onOpenReview} style={{ flex: 1 }} />}
        <Button title="Scan Again" onPress={onScanAgain} variant="outline" style={{ flex: 1 }} />
      </View>
    </View>
  );
}
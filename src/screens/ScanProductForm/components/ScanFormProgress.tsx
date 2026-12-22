import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';

interface Props { done: number; total: number }

/** Slim progress bar: how many required fields are filled. */
export default function ScanFormProgress({ done, total }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const complete = total > 0 && done >= total;
  const pct = total === 0 ? 0 : Math.min(100, Math.round((done / total) * 100));
  return (
    <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.base, paddingBottom: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.xs }}>
        <Text style={{ color: complete ? colors.success : colors.textSecondary, fontSize: fontSize.xs, fontWeight: fontWeight.semibold }}>
          {complete ? '✓ All required fields filled' : `${done} of ${total} required fields filled`}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs }}>{pct}%</Text>
      </View>
      <View style={{ height: 5, borderRadius: borderRadius.full, backgroundColor: colors.surfaceSecondary, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 5, borderRadius: borderRadius.full, backgroundColor: complete ? colors.success : colors.primary }} />
      </View>
    </View>
  );
}
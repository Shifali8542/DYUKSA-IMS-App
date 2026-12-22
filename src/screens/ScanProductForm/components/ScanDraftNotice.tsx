import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { SCAN_LABEL_FIELDS } from '../../../constants';

interface Props { reviewFields: string[] }

/** Slim banner shown when the form was pre-filled from a scan; names the fields the scan was unsure about. */
export default function ScanDraftNotice({ reviewFields }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const names = reviewFields.map((f) => SCAN_LABEL_FIELDS.find((d) => d.key === f)?.label ?? f);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.infoLight, borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.base }}>
      <Text style={{ fontSize: fontSize.md, marginRight: spacing.sm }}>📷</Text>
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>Pre-filled from your scan</Text>
        <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
          Compare with the photo above and fix anything wrong.
          {names.length > 0 ? ` Please double-check: ${names.join(', ')}.` : ''}
        </Text>
      </View>
    </View>
  );
}
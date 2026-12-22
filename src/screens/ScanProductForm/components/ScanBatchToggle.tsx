import React from 'react';
import { View, Text, Switch } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';

interface Props { value: boolean; onChange: (v: boolean) => void }

/** "Track expiry & batch (perishable)?" — rendered inside the Expiry & batch section.
 *  ON shows manufacturing/expiry dates + batch; OFF hides them (electronics, hardware…). */
export default function ScanBatchToggle({ value, onChange }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      backgroundColor: value ? colors.primaryLight : colors.surfaceSecondary,
      borderRadius: borderRadius.md, padding: spacing.md, marginBottom: value ? spacing.base : 0,
    }}>
      <View style={{ flex: 1, paddingRight: spacing.md }}>
        <Text style={{ color: colors.textPrimary, fontSize: fontSize.base, fontWeight: fontWeight.medium }}>
          Track expiry & batch (perishable)?
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
          {value ? 'On — food, medicine. Dates are required.' : 'Off — electronics, stationery, hardware.'}
        </Text>
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} />
    </View>
  );
}
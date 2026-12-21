import React from 'react';
import { View, Text, Switch } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';

interface Props { value: boolean; onChange: (v: boolean) => void }

/** "Track expiry & batch (perishable)?" — ON shows manufacturing/expiry dates + batch; OFF hides them (electronics, hardware…). */
export default function ScanBatchToggle({ value, onChange }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  return (
    <Card style={{ marginBottom: spacing.base }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: spacing.md }}>
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.base, fontWeight: fontWeight.medium }}>
            Track expiry & batch (perishable)?
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
            {value ? 'On — food, medicine. Manufacturing & expiry dates are required.' : 'Off — electronics, stationery, hardware. No dates needed.'}
          </Text>
        </View>
        <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.border }} />
      </View>
    </Card>
  );
}
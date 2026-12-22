import React, { useState, type ReactNode } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';

interface Props {
  title: string;
  icon: string;
  /** Required-field status chip: null = no required fields in this section. */
  status?: { done: number; total: number } | null;
  collapsible?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** A titled card that groups related form fields; optionally collapsible, with a "2/3" / "✓" completion chip. */
export default function FormSection({ title, icon, status, collapsible = false, defaultOpen = true, children }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  const complete = !!status && status.total > 0 && status.done >= status.total;

  const header = (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: open ? spacing.base : 0 }}>
      <View style={{ width: 32, height: 32, borderRadius: borderRadius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md }}>
        <Text style={{ fontSize: 16 }}>{icon}</Text>
      </View>
      <Text style={{ flex: 1, color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>{title}</Text>
      {status && status.total > 0 && (
        <View style={{ backgroundColor: complete ? colors.successLight : colors.surfaceSecondary, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm, paddingVertical: 2, marginLeft: spacing.sm }}>
          <Text style={{ color: complete ? colors.success : colors.textSecondary, fontSize: fontSize.xs, fontWeight: fontWeight.semibold }}>
            {complete ? '✓ Done' : `${status.done}/${status.total}`}
          </Text>
        </View>
      )}
      {collapsible && <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginLeft: spacing.sm }}>{open ? '▲' : '▼'}</Text>}
    </View>
  );

  return (
    <Card style={{ marginBottom: spacing.base }}>
      {collapsible ? <TouchableOpacity activeOpacity={0.7} onPress={() => setOpen((o) => !o)}>{header}</TouchableOpacity> : header}
      {open && children}
    </Card>
  );
}
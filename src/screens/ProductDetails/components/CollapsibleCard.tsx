import React, { useState, type ReactNode } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';

interface Props {
  title: string;
  /** Small grey text after the title, e.g. "· 2". */
  count?: string | number;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** A card that shows only its title row until tapped (keeps long sections out of the way on Product Details). */
export default function CollapsibleCard({ title, count, defaultOpen = false, children }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card style={{ marginBottom: spacing.md }}>
      <TouchableOpacity
        activeOpacity={0.7} onPress={() => setOpen((o) => !o)}
        accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 28 }}
      >
        <Text style={{ color: colors.textPrimary, fontSize: fontSize.md, fontWeight: fontWeight.semibold }}>
          {title}
          {count !== undefined && <Text style={{ color: colors.textSecondary, fontWeight: fontWeight.regular }}>{`  · ${count}`}</Text>}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: fontSize.base }}>{open ? '⌃' : '⌄'}</Text>
      </TouchableOpacity>
      {open && <View style={{ marginTop: spacing.base }}>{children}</View>}
    </Card>
  );
}
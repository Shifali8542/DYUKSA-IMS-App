import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import { SCAN_LABEL_SECTIONS } from '../../../constants';
import {
  isFieldRequired, isFieldVisible,
  type ScanLabelErrors, type ScanLabelForm, type ScanLabelKey,
} from '../../../utils/scanOnboarding';

/** Short tab names for the form sections (ids come from SCAN_LABEL_SECTIONS). */
export const SECTION_TAB_LABEL: Record<string, string> = {
  basic: 'Basics', batch: 'Expiry', price: 'Price', codes: 'Codes',
};

interface Props {
  activeId: string;
  onSelect: (id: string) => void;
  form: ScanLabelForm;
  errors: ScanLabelErrors;
  isBatchTracked: boolean;
  /** Override which fields count as required (edit screen). Default: the scan rules. */
  requiredKeys?: readonly string[];
}

/** True when a section still has an empty required field (or a validation error). */
export function sectionNeedsAttention(sectionId: string, form: ScanLabelForm, errors: ScanLabelErrors, isBatchTracked: boolean, requiredKeys?: readonly string[]): boolean {
  const section = SCAN_LABEL_SECTIONS.find((s) => s.id === sectionId);
  if (!section) return false;
  return section.rows.flat().some((k) => {
    if (!isFieldVisible(k, isBatchTracked)) return false;
    if (errors[k as ScanLabelKey]) return true;
    const req = requiredKeys ? requiredKeys.includes(k) : isFieldRequired(k, isBatchTracked);
    return req && String(form[k as ScanLabelKey] ?? '').trim() === '';
  });
}

/** Pill tabs (Basics / Expiry / Price / Codes) — a red dot marks a tab with missing required fields. */
export default function ScanSectionTabs({ activeId, onSelect, form, errors, isBatchTracked, requiredKeys }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  return (
    <View style={{ backgroundColor: colors.background }}>
      <ScrollView
        horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: spacing.base, paddingVertical: spacing.md }}
      >
        {SCAN_LABEL_SECTIONS.map((s) => {
          const active = s.id === activeId;
          const attention = sectionNeedsAttention(s.id, form, errors, isBatchTracked, requiredKeys);
          return (
            <TouchableOpacity
              key={s.id} onPress={() => onSelect(s.id)} activeOpacity={0.8}
              accessibilityRole="tab" accessibilityState={{ selected: active }}
              style={{
                flexDirection: 'row', alignItems: 'center', marginRight: spacing.sm,
                paddingHorizontal: spacing.base, paddingVertical: spacing.sm,
                borderRadius: borderRadius.full, borderWidth: 1,
                backgroundColor: active ? colors.primary : colors.surface,
                borderColor: active ? colors.primary : colors.border,
              }}
            >
              <Text style={{ color: active ? '#fff' : colors.textPrimary, fontSize: fontSize.sm, fontWeight: active ? fontWeight.semibold : fontWeight.regular }}>
                {SECTION_TAB_LABEL[s.id] ?? s.title}
              </Text>
              {attention && (
                <View style={{ width: 8, height: 8, borderRadius: 4, marginLeft: spacing.xs, backgroundColor: active ? '#fff' : colors.danger }} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}
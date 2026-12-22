import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Input from '../../../components/Input/Input';
import { SCAN_LABEL_FIELDS, SCAN_LABEL_SECTIONS } from '../../../constants';
import {
  isFieldRequired, isFieldVisible, normalizeDateField,
  type ScanLabelErrors, type ScanLabelForm, type ScanLabelKey,
} from '../../../utils/scanOnboarding';
import FormSection from './FormSection';
import ScanBatchToggle from './ScanBatchToggle';

interface Props {
  form: ScanLabelForm;
  errors: ScanLabelErrors;
  reviewFields: string[];
  isBatchTracked: boolean;
  /** Overrides which fields show the * (and count as required). Default: the scan rules (SCAN_LABEL_FIELDS). */
  requiredKeys?: readonly string[];
  /** When set, only this section is rendered (used by the tabbed scan form). */
  sectionId?: string;
  onToggleBatchTracked: (v: boolean) => void;
  onChange: <K extends ScanLabelKey>(key: K, value: ScanLabelForm[K]) => void;
}

/** Renders the 17 label fields grouped into sections (layout comes from SCAN_LABEL_SECTIONS). */
export default function ScanLabelFields({ form, errors, reviewFields, isBatchTracked, requiredKeys, sectionId, onToggleBatchTracked, onChange }: Props) {
  const { spacing } = useTheme();
  const isReq = (key: string) => (requiredKeys ? requiredKeys.includes(key) && isFieldVisible(key, isBatchTracked) : isFieldRequired(key, isBatchTracked));
  const defs = useMemo(() => new Map(SCAN_LABEL_FIELDS.map((f) => [f.key, f])), []);

  const renderField = (key: string) => {
    const def = defs.get(key);
    if (!def || !isFieldVisible(key, isBatchTracked)) return null;
    const k = key as ScanLabelKey;
    return (
      <View key={key} style={{ flex: 1 }}>
        <Input
          label={`${def.label}${isReq(key) ? ' *' : ''}`}
          value={form[k] as string}
          onChangeText={(v) => onChange(k, v as never)}
          onBlur={def.kind === 'date' ? () => onChange(k, normalizeDateField(k as 'manufacturing_date' | 'expiry_date', form[k] as string) as never) : undefined}
          placeholder={def.placeholder}
          keyboardType={def.kind === 'number' ? 'decimal-pad' : 'default'}
          autoCapitalize={def.kind === 'text' ? 'sentences' : 'none'}
          error={errors[k]}
        />
      </View>
    );
  };

  return (
    <>
      {SCAN_LABEL_SECTIONS.filter((s) => !sectionId || s.id === sectionId).map((section) => {
        const keys = section.rows.flat().filter((k) => isFieldVisible(k, isBatchTracked));
        const required = keys.filter(isReq);
        const status = required.length
          ? { total: required.length, done: required.filter((k) => String(form[k as ScanLabelKey] ?? '').trim() !== '').length }
          : null;
        const hasValue = keys.some((k) => String(form[k as ScanLabelKey] ?? '').trim() !== '' || reviewFields.includes(k) || errors[k as ScanLabelKey]);

        return (
          <FormSection
            key={section.id}
            title={section.title} icon={section.icon} status={status}
            collapsible={!sectionId && section.collapsible} defaultOpen={!!sectionId || !section.collapsible || hasValue}
          >
            {section.batch && <ScanBatchToggle value={isBatchTracked} onChange={onToggleBatchTracked} />}
            {section.rows.map((row) => {
              const fields = row.map(renderField).filter(Boolean);
              if (fields.length === 0) return null;
              return (
                <View key={row.join('-')} style={{ flexDirection: 'row', gap: spacing.md }}>
                  {fields}
                </View>
              );
            })}
          </FormSection>
        );
      })}
    </>
  );
}
import React from 'react';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';
import Input from '../../../components/Input/Input';
import { SCAN_BATCH_FIELD_KEYS, SCAN_BATCH_REQUIRED_KEYS, SCAN_LABEL_FIELDS } from '../../../constants';
import { normalizeDateField, type ScanLabelErrors, type ScanLabelForm, type ScanLabelKey } from '../../../utils/scanOnboarding';
interface Props {
  form: ScanLabelForm;
  errors: ScanLabelErrors;
  reviewFields: string[];
  isBatchTracked: boolean;
  onChange: <K extends ScanLabelKey>(key: K, value: ScanLabelForm[K]) => void;
}

/** Renders the 17 label fields from SCAN_LABEL_FIELDS (text / number / date inputs). */
export default function ScanLabelFields({ form, errors, reviewFields, isBatchTracked, onChange }: Props) {
  const { colors, spacing } = useTheme();

  return (
    <Card style={{ marginBottom: spacing.base }}>
      {SCAN_LABEL_FIELDS.map(({ key, label, kind, required, placeholder }) => {
        const k = key as ScanLabelKey;
        const highlighted = reviewFields.includes(key);
        if (!isBatchTracked && SCAN_BATCH_FIELD_KEYS.includes(key)) return null;   // dates + batch hidden when not perishable
        const isRequired = required || (isBatchTracked && SCAN_BATCH_REQUIRED_KEYS.includes(key));

        return (
          <Input
            key={key}
            label={`${label}${isRequired ? ' *' : ''}`}
            value={form[k] as string}
            onChangeText={(v) => onChange(k, v as never)}
            onBlur={kind === 'date' ? () => onChange(k, normalizeDateField(k as 'manufacturing_date' | 'expiry_date', form[k] as string) as never) : undefined}
            placeholder={placeholder}
            keyboardType={kind === 'number' ? 'decimal-pad' : 'default'}
            autoCapitalize={kind === 'text' ? 'sentences' : 'none'}
            error={errors[k]}
            style={highlighted ? { backgroundColor: colors.warningLight } : undefined}
          />
        );
      })}
    </Card>
  );
}
import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';
import Badge from '../../../components/Badge/Badge';
import Button from '../../../components/Button/Button';
import Input from '../../../components/Input/Input';
import { SCAN_STATUS_LABEL, SCAN_OUTCOME_LABEL } from '../../../constants';
import type { ReviewQueueItem } from '../../../types';

interface Props {
  item: ReviewQueueItem;
  busy: boolean;
  canCreateProduct: boolean;
  onConfirm: () => void;
  onPickProduct: () => void;
  onCorrect: (barcode: string) => void;
  onCreateProduct: () => void;
}

/** One unresolved scan: confirm the suggested product, pick another, type the right barcode, or create a new product. */
export default function ReviewItemCard({ item, busy, canCreateProduct, onConfirm, onPickProduct, onCorrect, onCreateProduct }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  const [typing, setTyping] = useState(false);
  const [barcode, setBarcode] = useState('');
  const scan = item.scan_request;
  const hasDraft = !!scan.onboarding_draft && Object.keys(scan.onboarding_draft).length > 0;

  return (
    <Card style={{ marginBottom: spacing.base }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.textPrimary, fontSize: fontSize.base, fontWeight: fontWeight.semibold }}>
          Scan #{scan.id}
        </Text>
        <Badge label={scan.outcome ? SCAN_OUTCOME_LABEL[scan.outcome] : 'Review'} variant="warning" />
      </View>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm, marginTop: 2 }}>
        {SCAN_STATUS_LABEL[scan.status] ?? scan.status}
        {scan.identifier_value ? `  •  Code: ${scan.identifier_value}` : ''}
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
        {new Date(scan.created_at).toLocaleString()}
      </Text>

      {typing ? (
        <View style={{ marginTop: spacing.base }}>
          <Input label="Correct barcode" value={barcode} onChangeText={setBarcode} placeholder="Type the right barcode" keyboardType="number-pad" />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button title="Submit" onPress={() => onCorrect(barcode.trim())} loading={busy} disabled={!barcode.trim()} style={{ flex: 1 }} />
            <Button title="Cancel" onPress={() => setTyping(false)} variant="outline" disabled={busy} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <View style={{ marginTop: spacing.base, gap: spacing.sm }}>
          {!!scan.matched_product && <Button title="Confirm Suggested Product" onPress={onConfirm} loading={busy} />}
          <Button title="Pick a Product" onPress={onPickProduct} variant="outline" disabled={busy} />
          <Button title="Type Correct Barcode" onPress={() => setTyping(true)} variant="outline" disabled={busy} />
          {canCreateProduct && hasDraft && <Button title="Create New Product" onPress={onCreateProduct} variant="ghost" disabled={busy} />}
        </View>
      )}
    </Card>
  );
}
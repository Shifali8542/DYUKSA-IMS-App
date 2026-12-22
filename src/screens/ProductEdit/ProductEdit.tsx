import React, { useEffect } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { useProductEditForm } from './hooks/useProductEditForm';
import { PRODUCT_EDIT_REQUIRED } from '../../utils/productEdit';
import Button from '../../components/Button/Button';
import Loader from '../../components/Loader/Loader';
import ScanFormHeader from '../ScanProductForm/components/ScanFormHeader';
import ScanImagePreview from '../ScanProductForm/components/ScanImagePreview';
import ScanFormProgress from '../ScanProductForm/components/ScanFormProgress';
import ScanLabelFields from '../ScanProductForm/components/ScanLabelFields';
import type { MainStackParamList } from '../../types';

type Props = NativeStackScreenProps<MainStackParamList, 'ProductEdit'>;

/** Edit an existing product with the scan form: photo on top, progress bar, the same 17 fields in the same sections. */
export default function ProductEditScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const {
    form, setField, isBatchTracked, toggleBatchTracked, errors, progress,
    loading, saving, saved, photoWarning, handleSave, images, addPhoto,
  } = useProductEditForm(productId);

  useEffect(() => {
    if (saved) {
      const note = photoWarning ? `\n\nNote: ${photoWarning}` : '';
      Alert.alert('Success', `Product updated.${note}`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    }
  }, [saved]);

  const header = <ScanFormHeader title="Edit Product" onBack={() => navigation.goBack()} />;
  if (loading || !form) return <View style={{ flex: 1, backgroundColor: colors.background }}>{header}<Loader fullScreen message="Loading…" /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScanImagePreview images={images} onAdd={addPhoto} />
          <ScanFormProgress done={progress.done} total={progress.total} />

          <ScrollView
            contentContainerStyle={{ padding: spacing.base, paddingBottom: spacing.xl }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={{ backgroundColor: colors.infoLight, borderRadius: borderRadius.md, padding: spacing.md, marginBottom: spacing.base }}>
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>✏️ Editing product</Text>
              <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
                Name, category, unit, brand, SKU, barcode and MRP are saved to the product. The other label fields (quantity, pack size, dates, batch…) are kept only when a new product is scanned.
              </Text>
            </View>

            <ScanLabelFields
              form={form}
              errors={errors}
              reviewFields={[]}
              isBatchTracked={isBatchTracked}
              requiredKeys={PRODUCT_EDIT_REQUIRED}
              onToggleBatchTracked={toggleBatchTracked}
              onChange={setField}
            />
          </ScrollView>

          <View style={{ padding: spacing.base, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Button title="Save Changes" onPress={handleSave} loading={saving} fullWidth />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
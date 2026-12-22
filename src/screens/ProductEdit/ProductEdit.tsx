import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { useProductEditForm } from './hooks/useProductEditForm';
import { PRODUCT_EDIT_REQUIRED, validateEditForm } from '../../utils/productEdit';
import Button from '../../components/Button/Button';
import Loader from '../../components/Loader/Loader';
import ScanFormHeader from '../ScanProductForm/components/ScanFormHeader';
import ScanImagePreview from '../ScanProductForm/components/ScanImagePreview';
import ScanFormProgress from '../ScanProductForm/components/ScanFormProgress';
import ScanLabelFields from '../ScanProductForm/components/ScanLabelFields';
import ScanSectionTabs, { sectionNeedsAttention } from '../ScanProductForm/components/ScanSectionTabs';
import { SCAN_LABEL_SECTIONS } from '../../constants';
import type { MainStackParamList } from '../../types';

type Props = NativeStackScreenProps<MainStackParamList, 'ProductEdit'>;

/** Short names for the 'Next: …' button, by section id. */
const SECTION_NEXT: Record<string, string> = { basic: 'Basics', batch: 'Expiry', price: 'Price', codes: 'Codes' };

/** Edit an existing product with the scan form: photo on top, progress bar, the same 17 fields in the same sections. */
export default function ProductEditScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const { colors, spacing, fontSize } = useTheme();
  const [activeId, setActiveId] = useState<string>(SCAN_LABEL_SECTIONS[0].id);
  const scrollRef = useRef<ScrollView>(null);
  const {
    form, setField, isBatchTracked, toggleBatchTracked, errors, progress,
    loading, saving, saved, handleSave, images,
  } = useProductEditForm(productId);

  useEffect(() => {
    if (saved) {
      Alert.alert('Success', 'Product updated.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    }
  }, [saved]);

  const sectionIds = SCAN_LABEL_SECTIONS.map((x) => x.id as string);
  const activeIndex = Math.max(0, sectionIds.indexOf(activeId));
  const isLast = activeIndex === sectionIds.length - 1;
  const nextTitle = !isLast ? SECTION_NEXT[sectionIds[activeIndex + 1]] : '';
  const goTo = (id: string) => { setActiveId(id); scrollRef.current?.scrollTo({ y: 0, animated: false }); };

  // Save: if validation fails, jump to the first tab that has a problem
  const onSave = async () => {
    const ok = await handleSave();
    if (!ok && form) {
      const fresh = validateEditForm(form); // state `errors` isn't updated yet
      const bad = sectionIds.find((id) => sectionNeedsAttention(id, form, fresh, isBatchTracked, PRODUCT_EDIT_REQUIRED));
      if (bad) goTo(bad);
    }
  };

  const header = <ScanFormHeader title="Edit Product" onBack={() => navigation.goBack()} />;
  if (loading || !form) return <View style={{ flex: 1, backgroundColor: colors.background }}>{header}<Loader fullScreen message="Loading…" /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {header}
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScanImagePreview images={images} />
          <ScanFormProgress done={progress.done} total={progress.total} />
          <ScanSectionTabs activeId={activeId} onSelect={goTo} form={form} errors={errors} isBatchTracked={isBatchTracked} requiredKeys={PRODUCT_EDIT_REQUIRED} />

          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ paddingHorizontal: spacing.base, paddingBottom: spacing.xl }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <ScanLabelFields
              form={form}
              errors={errors}
              reviewFields={[]}
              sectionId={activeId}
              isBatchTracked={isBatchTracked}
              requiredKeys={PRODUCT_EDIT_REQUIRED}
              onToggleBatchTracked={toggleBatchTracked}
              onChange={setField}
            />
          </ScrollView>

          <View style={{ flexDirection: 'row', alignItems: 'center', padding: spacing.base, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text style={{ flex: 1, color: colors.textSecondary, fontSize: fontSize.sm, marginRight: spacing.md }}>
              {progress.done} of {progress.total} required filled
            </Text>
            <View style={{ flex: 2 }}>
              {isLast
                ? <Button title="Save Changes" onPress={onSave} loading={saving} fullWidth />
                : <Button title={`Next: ${nextTitle}`} onPress={() => goTo(sectionIds[activeIndex + 1])} fullWidth />}
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
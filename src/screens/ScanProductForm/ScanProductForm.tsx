import React, { useEffect, useRef, useState } from 'react';
import { View, Text, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { useScanProductForm } from './hooks/useScanProductForm';
import Button from '../../components/Button/Button';
import Loader from '../../components/Loader/Loader';
import ScanLabelFields from './components/ScanLabelFields';
import ScanImagePreview from './components/ScanImagePreview';
import ScanFormProgress from './components/ScanFormProgress';
import ScanFormHeader from './components/ScanFormHeader';
import ScanSectionTabs, { sectionNeedsAttention } from './components/ScanSectionTabs';
import { SCAN_LABEL_SECTIONS } from '../../constants';
import { validateLabelForm } from '../../utils/scanOnboarding';
import type { MainStackParamList } from '../../types';

type Props = NativeStackScreenProps<MainStackParamList, 'ScanProductForm'>;

/** Short names for the 'Next: …' button, by section id. */
const SECTION_NEXT: Record<string, string> = { basic: 'Basics', batch: 'Expiry', price: 'Price', codes: 'Codes' };

/** Add-product form for a scanned product: exactly the 17 label fields, pre-filled from the scan's onboarding_draft. */
export default function ScanProductFormScreen({ route, navigation }: Props) {
  const { scanDraft } = route.params;
  const { colors, spacing, fontSize } = useTheme();
  const [activeId, setActiveId] = useState<string>(SCAN_LABEL_SECTIONS[0].id);
  const scrollRef = useRef<ScrollView>(null);
  const {
    form, images, progress, setField, isBatchTracked, toggleBatchTracked, errors, reviewFields,
    loading, saving, saved, onboardError, photoWarning, handleSave,
  } = useScanProductForm(scanDraft);

  useEffect(() => {
    if (saved) {
      Alert.alert('Success', 'Product created.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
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
    if (!ok) {
      const freshErrors = validateLabelForm(form, isBatchTracked); // state `errors` isn't updated yet
      const bad = sectionIds.find((id) => sectionNeedsAttention(id, form, freshErrors, isBatchTracked));
      if (bad) goTo(bad);
    }
  };

  // Own compact header (the navigator's header is hidden for this screen — see MainNavigator)
  const header = <ScanFormHeader title="New Product" onBack={() => navigation.goBack()} />;

  if (loading) return <View style={{ flex: 1, backgroundColor: colors.background }}>{header}<Loader fullScreen message="Loading…" /></View>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
    {header}
      <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {/* Sticky: the scan photo + progress stay visible while the fields are filled */}
          <ScanImagePreview images={images} />
          <ScanFormProgress done={progress.done} total={progress.total} />
          <ScanSectionTabs activeId={activeId} onSelect={goTo} form={form} errors={errors} isBatchTracked={isBatchTracked} />

          <ScrollView
            ref={scrollRef}
            contentContainerStyle={{ paddingHorizontal: spacing.base, paddingBottom: spacing.xl }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <ScanLabelFields
              form={form}
              errors={errors}
              reviewFields={reviewFields}
              sectionId={activeId}
              isBatchTracked={isBatchTracked}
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
                ? <Button title="Save Product" onPress={onSave} loading={saving} fullWidth />
                : <Button title={`Next: ${nextTitle}`} onPress={() => goTo(sectionIds[activeIndex + 1])} fullWidth />}
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
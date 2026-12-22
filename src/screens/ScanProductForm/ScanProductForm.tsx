
import React, { useEffect } from 'react';
import { View, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTheme } from '../../theme/ThemeContext';
import { useScanProductForm } from './hooks/useScanProductForm';
import Button from '../../components/Button/Button';
import Loader from '../../components/Loader/Loader';
import ScanDraftNotice from './components/ScanDraftNotice';
import ScanLabelFields from './components/ScanLabelFields';
import ScanImagePreview from './components/ScanImagePreview';
import ScanFormProgress from './components/ScanFormProgress';
import ScanFormHeader from './components/ScanFormHeader';
import type { MainStackParamList } from '../../types';

type Props = NativeStackScreenProps<MainStackParamList, 'ScanProductForm'>;

/** Add-product form for a scanned product: exactly the 17 label fields, pre-filled from the scan's onboarding_draft. */
export default function ScanProductFormScreen({ route, navigation }: Props) {
  const { scanDraft } = route.params;
    const { colors, spacing } = useTheme();
    const {
    form, images, progress, setField, isBatchTracked, toggleBatchTracked, errors, reviewFields,
    loading, saving, saved, onboardError, photoWarning, handleSave,
  } = useScanProductForm(scanDraft);

  useEffect(() => {
    if (saved) {
      const note = onboardError
               ? `\n\nNote: the label details could not be sent for training (${onboardError}). The product itself is saved.`
        : '';
      const photoNote = photoWarning ? `\n\nNote: ${photoWarning}` : '';
      Alert.alert('Success', `Product created.${note}${photoNote}`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    }
  }, [saved]);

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

          <ScrollView
            contentContainerStyle={{ padding: spacing.base, paddingBottom: spacing.xl }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <ScanDraftNotice reviewFields={reviewFields} />
            <ScanLabelFields
              form={form}
              errors={errors}
              reviewFields={reviewFields}
              isBatchTracked={isBatchTracked}
              onToggleBatchTracked={toggleBatchTracked}
              onChange={setField}
            />
          </ScrollView>

          <View style={{ padding: spacing.base, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Button title="Save Product" onPress={handleSave} loading={saving} fullWidth />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
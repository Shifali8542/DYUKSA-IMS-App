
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
import ScanBatchToggle from './components/ScanBatchToggle';
import type { MainStackParamList } from '../../types';

type Props = NativeStackScreenProps<MainStackParamList, 'ScanProductForm'>;

/** Add-product form for a scanned product: exactly the 17 label fields, pre-filled from the scan's onboarding_draft. */
export default function ScanProductFormScreen({ route, navigation }: Props) {
  const { scanDraft } = route.params;
  const { colors, spacing } = useTheme();
  const {
    form, setField, isBatchTracked, toggleBatchTracked, errors, reviewFields,
    loading, saving, saved, onboardError, handleSave,
  } = useScanProductForm(scanDraft);

  useEffect(() => {
    if (saved) {
      const note = onboardError
        ? `\n\nNote: the label details could not be sent for training (${onboardError}). The product itself is saved.`
        : '';
      Alert.alert('Success', `Product created.${note}`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    }
  }, [saved]);

  if (loading) return <Loader fullScreen message="Loading…" />;

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={{ padding: spacing.base, paddingBottom: spacing.xl }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <ScanDraftNotice reviewFields={reviewFields} />
          <ScanBatchToggle value={isBatchTracked} onChange={toggleBatchTracked} />
          <ScanLabelFields
            form={form}
            errors={errors}
            reviewFields={reviewFields}
            isBatchTracked={isBatchTracked}
            onChange={setField}
          />
        </ScrollView>

        <View style={{ padding: spacing.base, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border }}>
          <Button title="Save Product" onPress={handleSave} loading={saving} fullWidth />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity } from 'react-native';
import { styles } from '../scanner.styles';
import { useTheme } from '../../../theme/ThemeContext';
import Button from '../../../components/Button/Button';
import { SCAN_CONFIG } from '../../../constants';
import ScanImageViewer from '../../ScanProductForm/components/ScanImageViewer';

interface Props {
  photos: string[];
  onTakePhoto: () => void;
  onPickFromGallery: () => void;
  onRemoveLast: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}

/** Multi-angle scan: add several photos of one product (front, back, side…) and send them together. */
export default function PhotoCollectorCard({ photos, onTakePhoto, onPickFromGallery, onRemoveLast, onSubmit, onCancel }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const max = SCAN_CONFIG.MAX_SCAN_PHOTOS;
  const full = photos.length >= max;
  const [viewIndex, setViewIndex] = useState<number | null>(null);   // photo opened full screen (zoomable)

  return (
    <View style={[styles.resultCard, { backgroundColor: colors.surface, padding: spacing.lg }]}>
      <Text style={{ color: colors.primary, fontSize: fontSize.xs, fontWeight: fontWeight.medium, marginBottom: spacing.xs }}>
        MULTI-ANGLE SCAN · {photos.length}/{max} PHOTOS
      </Text>
      <Text style={{ color: colors.textSecondary, fontSize: fontSize.sm }}>
        {photos.length === 0
          ? 'Take a photo of the front, then add the back or sides. More angles = less typing.'
          : 'Add another angle (e.g. the back with expiry/batch), or scan now.'}
      </Text>

      {photos.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.sm }}>
          {photos.map((uri, i) => (
            <TouchableOpacity key={`${uri}_${i}`} onPress={() => setViewIndex(i)} activeOpacity={0.8} accessibilityLabel="Open photo">
              <Image source={{ uri }} style={{ width: 56, height: 56, borderRadius: borderRadius.sm, marginRight: spacing.sm }} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        <Button title={photos.length === 0 ? '📷 Take photo' : '📷 Add another angle'} onPress={onTakePhoto} disabled={full} variant="outline" style={{ flex: 1 }} />
        <Button title="🖼 Gallery" onPress={onPickFromGallery} disabled={full} variant="outline" />
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        <Button title="Cancel" onPress={onCancel} variant="ghost" />
        {photos.length > 0 && <Button title="Undo" onPress={onRemoveLast} variant="ghost" />}
        <Button
          title={photos.length === 0 ? 'Scan' : `Scan ${photos.length} photo${photos.length === 1 ? '' : 's'}`}
          onPress={onSubmit}
          disabled={photos.length === 0}
          style={{ flex: 1 }}
        />
      </View>

      <ScanImageViewer images={photos} startIndex={viewIndex ?? 0} visible={viewIndex !== null} onClose={() => setViewIndex(null)} />
    </View>
  );
}
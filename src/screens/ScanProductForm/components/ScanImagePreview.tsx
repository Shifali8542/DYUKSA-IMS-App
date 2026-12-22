import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import ScanImageViewer from './ScanImageViewer';

interface Props { images: string[]; onAdd?: () => void; /** Optional heading above the hint line (none by default). */ title?: string }

/**
 * Sticky photo preview shown above the form, so the label stays in view while the fields are filled.
 * Compact card: small photo + hint + thumbnails. Tap the photo to open all photos full screen (pinch / double-tap to zoom).
 */
export default function ScanImagePreview({ images, onAdd, title }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const [selected, setSelected] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  if (images.length === 0 && !onAdd) return null;
  // No photo yet but adding is allowed (edit screen): show a tappable placeholder
  if (images.length === 0) {
    return (
      <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.base, paddingVertical: spacing.sm }}>
        <TouchableOpacity
          onPress={onAdd} activeOpacity={0.8}
          style={{ height: 110, borderRadius: borderRadius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, backgroundColor: colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: colors.primary, fontSize: fontSize.base, fontWeight: fontWeight.semibold }}>📷  Add product photo</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const open = (i: number) => { setSelected(i); setViewerOpen(true); };
  const main = images[Math.min(selected, images.length - 1)];
  const thumb = 22;

  return (
    <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.base, paddingTop: spacing.sm, paddingBottom: spacing.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity activeOpacity={0.9} onPress={() => open(selected)} accessibilityLabel="Open photos full screen">
          <Image source={{ uri: main }} resizeMode="cover" style={{ width: 64, height: 64, borderRadius: borderRadius.md, backgroundColor: '#0F172A' }} />
          <View style={{ position: 'absolute', right: 3, bottom: 3, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: borderRadius.full, paddingHorizontal: 5, paddingVertical: 1 }}>
            <Text style={{ color: '#fff', fontSize: 10 }}>⤢</Text>
          </View>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: spacing.md }}>
          {!!title && <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>{title}</Text>}
          <Text style={{ color: colors.textPrimary, fontSize: fontSize.sm, marginTop: title ? 2 : 0 }}>
            {images.length > 1 ? `Tap the photo to see all ${images.length} and zoom in.` : 'Tap the photo to zoom in.'}
          </Text>
          {(images.length > 1 || !!onAdd) && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.xs }}>
              {images.map((uri, i) => (
                <TouchableOpacity
                  key={uri} onPress={() => setSelected(i)} activeOpacity={0.8}
                  style={{ marginRight: 4, borderRadius: 5, borderWidth: 2, borderColor: i === selected ? colors.primary : colors.border }}
                >
                  <Image source={{ uri }} style={{ width: thumb, height: thumb, borderRadius: 3 }} />
                </TouchableOpacity>
              ))}
              {onAdd && (
                <TouchableOpacity
                  onPress={onAdd} accessibilityLabel="Add photo"
                  style={{ width: thumb + 4, height: thumb + 4, borderRadius: 5, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ color: colors.primary, fontSize: 14 }}>＋</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          )}
        </View>
      </View>

      <ScanImageViewer images={images} startIndex={selected} visible={viewerOpen} onClose={() => setViewerOpen(false)} />
    </View>
  );
}
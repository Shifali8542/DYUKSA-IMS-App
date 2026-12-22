import React, { useEffect, useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity, Keyboard } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import ScanImageViewer from './ScanImageViewer';

interface Props { images: string[]; onAdd?: () => void }

/** True while the on-screen keyboard is open. */
function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setVisible(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return visible;
}

export default function ScanImagePreview({ images, onAdd }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const compact = useKeyboardVisible();
  const [selected, setSelected] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  if (images.length === 0 && !onAdd) return null;

  if (images.length === 0) {
    return (
      <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.base, paddingVertical: spacing.sm }}>
        <TouchableOpacity
          onPress={onAdd} activeOpacity={0.8}
          style={{ height: compact ? 56 : 110, borderRadius: borderRadius.md, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, backgroundColor: colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ color: colors.primary, fontSize: fontSize.base, fontWeight: fontWeight.semibold }}>📷  Add product photo</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const open = (i: number) => { setSelected(i); setViewerOpen(true); };
  const main = images[Math.min(selected, images.length - 1)];


  return (
    <View style={{ backgroundColor: colors.surface, paddingHorizontal: spacing.base, paddingTop: spacing.xs, paddingBottom: spacing.sm }}>
      {!compact && (
        <TouchableOpacity activeOpacity={0.9} onPress={() => open(selected)} accessibilityLabel="Open photo full screen">
          <Image
            source={{ uri: main }}
            resizeMode="contain"
            style={{ width: '100%', height: 150, borderRadius: borderRadius.md, backgroundColor: '#0F172A' }}
          />
          <View style={{ position: 'absolute', right: spacing.sm, bottom: spacing.sm, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
            <Text style={{ color: '#fff', fontSize: fontSize.xs, fontWeight: fontWeight.medium }}>⤢ Tap to zoom</Text>
          </View>
        </TouchableOpacity>
      )}

      {(compact || images.length > 1 || !!onAdd) && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: compact ? 0 : spacing.sm }}>
          {images.map((uri, i) => (
            <TouchableOpacity
              key={uri} onPress={() => (compact ? open(i) : setSelected(i))} activeOpacity={0.8}
              style={{ marginRight: spacing.sm, borderRadius: borderRadius.sm, borderWidth: 2, borderColor: i === selected ? colors.primary : 'transparent' }}
            >
              <Image source={{ uri }} style={{ width: compact ? 52 : 44, height: compact ? 52 : 44, borderRadius: borderRadius.sm - 2 }} />
                      </TouchableOpacity>
          ))}
          {onAdd && (
            <TouchableOpacity
              onPress={onAdd} accessibilityLabel="Add photo"
              style={{ width: compact ? 52 : 44, height: compact ? 52 : 44, borderRadius: borderRadius.sm, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm }}
            >
              <Text style={{ color: colors.primary, fontSize: 22 }}>＋</Text>
            </TouchableOpacity>
          )}
          {compact && (
            <Text style={{ alignSelf: 'center', color: colors.textSecondary, fontSize: fontSize.xs, marginLeft: spacing.xs }}>
              Tap a photo to enlarge
            </Text>
          )}
        </ScrollView>
      )}

      <ScanImageViewer images={images} startIndex={selected} visible={viewerOpen} onClose={() => setViewerOpen(false)} />
    </View>
  );
}
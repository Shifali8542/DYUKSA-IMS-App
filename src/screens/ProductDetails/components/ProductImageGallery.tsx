import React, { useState } from 'react';
import { View, Text, Image, ScrollView, TouchableOpacity } from 'react-native';
import { useTheme } from '../../../theme/ThemeContext';
import Card from '../../../components/Card/Card';
import ScanImageViewer from '../../ScanProductForm/components/ScanImageViewer';

interface Props { urls: string[] }

/** Product photo(s) at the top of Product Details: large picture, thumbnails to switch, tap to open full screen. */
export default function ProductImageGallery({ urls }: Props) {
  const { colors, spacing, fontSize, fontWeight, borderRadius } = useTheme();
  const [selected, setSelected] = useState(0);
  const [open, setOpen] = useState(false);
  if (urls.length === 0) return null;

  return (
    <Card style={{ marginBottom: spacing.base }} padding={spacing.sm}>
      <TouchableOpacity activeOpacity={0.9} onPress={() => setOpen(true)} accessibilityLabel="Open photo full screen">
        <Image source={{ uri: urls[Math.min(selected, urls.length - 1)] }} resizeMode="contain" style={{ width: '100%', height: 220, borderRadius: borderRadius.md, backgroundColor: '#0F172A' }} />
        <View style={{ position: 'absolute', right: spacing.sm, bottom: spacing.sm, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: borderRadius.full, paddingHorizontal: spacing.md, paddingVertical: spacing.xs }}>
          <Text style={{ color: '#fff', fontSize: fontSize.xs, fontWeight: fontWeight.medium }}>⤢ Tap to zoom</Text>
        </View>
      </TouchableOpacity>

      {urls.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.sm }}>
          {urls.map((uri, i) => (
            <TouchableOpacity key={uri} onPress={() => setSelected(i)} style={{ marginRight: spacing.sm, borderRadius: borderRadius.sm, borderWidth: 2, borderColor: i === selected ? colors.primary : 'transparent' }}>
              <Image source={{ uri }} style={{ width: 52, height: 52, borderRadius: borderRadius.sm - 2 }} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <ScanImageViewer images={urls} startIndex={selected} visible={open} onClose={() => setOpen(false)} />
    </Card>
  );
}
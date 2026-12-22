import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme/ThemeContext';
import ZoomableImage, { type ZoomableImageHandle } from '../../../components/ZoomableImage/ZoomableImage';

interface Props { images: string[]; startIndex: number; visible: boolean; onClose: () => void }

const ZOOM_STEP = 1.6;

/**
 * Full-screen photo viewer used everywhere a photo can be opened.
 * Zoom: pinch, double-tap, or the + / − buttons. Swipe sideways to change photo (disabled while zoomed in).
 */
export default function ScanImageViewer({ images, startIndex, visible, onClose }: Props) {
  const { spacing, fontSize, fontWeight } = useTheme();
  const { width, height } = useWindowDimensions();
  const pager = useRef<ScrollView>(null);
  const pages = useRef<Record<number, ZoomableImageHandle | null>>({});
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (visible) {
      setIndex(startIndex);
      setZoomed(false);
      setTimeout(() => pager.current?.scrollTo({ x: startIndex * width, animated: false }), 0);
    }
  }, [visible, startIndex, width]);

  const pill = { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 22, width: 44, height: 44, alignItems: 'center' as const, justifyContent: 'center' as const };
  const zoomBy = (f: number) => pages.current[index]?.zoomBy(f);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <ScrollView
          ref={pager}
          horizontal pagingEnabled showsHorizontalScrollIndicator={false}
          scrollEnabled={!zoomed}
          onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {images.map((uri, i) => (
            <View key={uri} style={{ width, height, justifyContent: 'center' }}>
              <ZoomableImage
                ref={(h) => { pages.current[i] = h; }}
                uri={uri} width={width} height={height}
                onZoomChange={(z) => { if (i === index) setZoomed(z); }}
              />
            </View>
          ))}
        </ScrollView>

        <SafeAreaView edges={['top', 'bottom']} pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'space-between', padding: spacing.base }}>
            <View pointerEvents="box-none" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              {images.length > 1 ? (
                <Text style={{ color: '#fff', fontSize: fontSize.sm, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 12, overflow: 'hidden' }}>
                  {index + 1} / {images.length}
                </Text>
              ) : <View />}
              <TouchableOpacity onPress={onClose} accessibilityLabel="Close photo" style={pill}>
                <Text style={{ color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold }}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Zoom controls — work on every device, no gesture needed */}
            <View pointerEvents="box-none" style={{ flexDirection: 'row', alignSelf: 'center', gap: spacing.md }}>
              <TouchableOpacity onPress={() => zoomBy(1 / ZOOM_STEP)} accessibilityLabel="Zoom out" style={pill}>
                <Text style={{ color: '#fff', fontSize: 26, fontWeight: fontWeight.medium, marginTop: -2 }}>−</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => pages.current[index]?.reset()} accessibilityLabel="Reset zoom" style={pill}>
                <Text style={{ color: '#fff', fontSize: fontSize.sm, fontWeight: fontWeight.semibold }}>1×</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => zoomBy(ZOOM_STEP)} accessibilityLabel="Zoom in" style={pill}>
                <Text style={{ color: '#fff', fontSize: 26, fontWeight: fontWeight.medium, marginTop: -2 }}>＋</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
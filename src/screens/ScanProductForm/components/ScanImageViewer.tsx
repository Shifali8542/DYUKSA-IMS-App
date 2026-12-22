import React, { useEffect, useRef } from 'react';
import { Modal, View, Text, ScrollView, Image, TouchableOpacity, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme/ThemeContext';

interface Props { images: string[]; startIndex: number; visible: boolean; onClose: () => void }

/** Full-screen photo viewer: swipe between photos, pinch to zoom (iOS) to read small label text. */
export default function ScanImageViewer({ images, startIndex, visible, onClose }: Props) {
    const { spacing, fontSize, fontWeight } = useTheme();
    const { width, height } = useWindowDimensions();
    const pager = useRef<ScrollView>(null);
    const [index, setIndex] = React.useState(startIndex);

    useEffect(() => {
        if (visible) {
            setIndex(startIndex);
            setTimeout(() => pager.current?.scrollTo({ x: startIndex * width, animated: false }), 0);
        }
    }, [visible, startIndex, width]);

    return (
        <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
            <View style={{ flex: 1, backgroundColor: '#000' }}>
                <ScrollView
                    ref={pager}
                    horizontal pagingEnabled showsHorizontalScrollIndicator={false}
                    onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                >
                    {images.map((uri) => (
                        <ScrollView
                            key={uri}
                            style={{ width, height }}
                            contentContainerStyle={{ width, height, justifyContent: 'center' }}
                            maximumZoomScale={4} minimumZoomScale={1}
                            showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false}
                            centerContent
                        >
                            <Image source={{ uri }} style={{ width, height }} resizeMode="contain" />
                        </ScrollView>
                    ))}
                </ScrollView>

                <SafeAreaView edges={['top', 'bottom']} pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                    <View pointerEvents="box-none" style={{ flex: 1, justifyContent: 'space-between', padding: spacing.base }}>
                        <TouchableOpacity
                            onPress={onClose} accessibilityLabel="Close photo"
                            style={{ alignSelf: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
                        >
                            <Text style={{ color: '#fff', fontSize: fontSize.md, fontWeight: fontWeight.bold }}>✕</Text>
                        </TouchableOpacity>
                        {images.length > 1 && (
                            <Text style={{ alignSelf: 'center', color: '#fff', fontSize: fontSize.sm, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: 12, overflow: 'hidden' }}>
                                {index + 1} / {images.length}
                            </Text>
                        )}
                    </View>
                </SafeAreaView>
            </View>
        </Modal>
    );
}
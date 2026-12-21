import React from 'react';
import { View, Text, Modal, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme/ThemeContext';
import SearchBar from '../../../components/SearchBar/SearchBar';
import { useProductSearch } from '../hooks/useProductSearch';
import type { Product } from '../../../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelect: (product: Product) => void;
}

export default function ProductPickerModal({ visible, onClose, onSelect }: Props) {
  const { colors, spacing, fontSize, fontWeight } = useTheme();
  const { search, setSearch, results, loading } = useProductSearch(visible);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: spacing.base }}>
          <Text style={{ flex: 1, color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: fontWeight.bold }}>
            Pick the product
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={{ color: colors.primary, fontSize: fontSize.base, fontWeight: fontWeight.semibold }}>Close</Text>
          </TouchableOpacity>
        </View>
        <View style={{ paddingHorizontal: spacing.base }}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search name, SKU or barcode" onClear={() => setSearch('')} />
        </View>
        {loading && <ActivityIndicator style={{ marginTop: spacing.lg }} color={colors.primary} />}
        <FlatList
          data={results}
          keyExtractor={(p) => String(p.id)}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: spacing.base }}
          ListEmptyComponent={!loading ? (
            <Text style={{ color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl }}>No products found</Text>
          ) : null}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => onSelect(item)}
              style={{ paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border }}
            >
              <Text style={{ color: colors.textPrimary, fontSize: fontSize.base, fontWeight: fontWeight.medium }}>{item.name}</Text>
              <Text style={{ color: colors.textSecondary, fontSize: fontSize.xs, marginTop: 2 }}>
                SKU: {item.sku}{item.barcode ? `  •  ${item.barcode}` : ''}
              </Text>
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}
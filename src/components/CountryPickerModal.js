import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../constants/colors';
import { COUNTRIES } from '../constants/countries';

export default function CountryPickerModal({
  visible,
  onClose,
  onSelect,
  title = 'Select country',
  searchDialCodes = false,
  showDialCode = false,
}) {
  const [search, setSearch] = useState('');

  const filtered = search.trim()
    ? COUNTRIES.filter(
        (c) =>
          c.name.toLowerCase().includes(search.trim().toLowerCase()) ||
          (searchDialCodes && c.dial.includes(search.trim()))
      )
    : COUNTRIES;

  function handleSelect(item) {
    setSearch('');
    onSelect(item);
    onClose();
  }

  function handleClose() {
    setSearch('');
    onClose();
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <View style={styles.box}>
          <Text style={styles.title}>{title}</Text>
          <TextInput
            style={styles.search}
            placeholder="Search country name..."
            placeholderTextColor={colors.muted}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => (
              <Pressable style={styles.item} onPress={() => handleSelect(item)}>
                <Text style={styles.itemFlag}>{item.flag}</Text>
                <Text style={styles.itemName}>{item.name}</Text>
                {showDialCode && <Text style={styles.itemDial}>{item.dial}</Text>}
              </Pressable>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            keyboardShouldPersistTaps="handled"
          />
          <Pressable onPress={handleClose} style={styles.cancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  box: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '75%',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brown,
    marginBottom: 14,
    textAlign: 'center',
  },
  search: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.brown,
    marginBottom: 12,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  itemFlag: { fontSize: 22, width: 30 },
  itemName: { flex: 1, fontSize: 14, color: colors.brown },
  itemDial: { fontSize: 14, fontWeight: '700', color: colors.muted },
  separator: { height: 1, backgroundColor: colors.beige },
  cancel: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelText: { fontSize: 14, color: colors.muted },
});

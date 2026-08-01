import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';

export default function EmailPreferencesScreen({ visible, onClose }) {
  const { emailPrefGeneral, emailPrefPersonalised, updateEmailPreferences } = useAppState();
  const [general, setGeneral] = useState(emailPrefGeneral);
  const [personalised, setPersonalised] = useState(emailPrefPersonalised);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setGeneral(emailPrefGeneral);
      setPersonalised(emailPrefPersonalised);
    }
  }, [visible, emailPrefGeneral, emailPrefPersonalised]);

  async function handleSave() {
    setSaving(true);
    await updateEmailPreferences({ general, personalised });
    setSaving(false);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>Email Preferences</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>General emails</Text>
              <Text style={styles.rowDesc}>Get the lowdown on what's new and special offers.</Text>
            </View>
            <Switch
              value={general}
              onValueChange={setGeneral}
              trackColor={{ false: colors.beige, true: colors.red }}
              thumbColor="#fff"
            />
          </View>

          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Personalised emails</Text>
              <Text style={styles.rowDesc}>
                Get announcements and offers tailored to you and your account activity.
              </Text>
            </View>
            <Switch
              value={personalised}
              onValueChange={setPersonalised}
              trackColor={{ false: colors.beige, true: colors.red }}
              thumbColor="#fff"
            />
          </View>
        </ScrollView>

        <Pressable
          style={[styles.saveButton, saving && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveButtonText}>Save</Text>
        </Pressable>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 4,
  },
  backArrow: { fontSize: 32, color: colors.brown, fontWeight: '300', width: 32 },
  topBarTitle: { fontSize: 16, fontWeight: '800', color: colors.brown },
  content: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 48 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.beige,
    gap: 16,
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.brown, marginBottom: 4 },
  rowDesc: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  saveButton: {
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginHorizontal: 24,
    marginBottom: 24,
  },
  saveButtonDisabled: { backgroundColor: '#e7d3d3' },
  saveButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});

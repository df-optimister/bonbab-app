import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';
import ModalScreen from '../components/ModalScreen';
import SubmitButton from '../components/SubmitButton';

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
    <ModalScreen
      visible={visible}
      onClose={onClose}
      title="Email Preferences"
      footer={
        <SubmitButton
          loading={saving}
          onPress={handleSave}
          label="Save"
          style={styles.saveButton}
        />
      }
    >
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
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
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
    marginHorizontal: 24,
    marginBottom: 24,
  },
});

import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';

const REASONS = [
  "I don't visit BONBAB often enough",
  'I have privacy or data concerns',
  "I'm having technical issues with the app",
  'I created a duplicate account',
  'Other',
];

export default function DeleteAccountScreen({ visible, onClose }) {
  const { stamps, rewards, deleteAccount } = useAppState();
  const [step, setStep] = useState('reason'); // 'reason' | 'confirm'
  const [reason, setReason] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (visible) {
      setStep('reason');
      setReason(null);
      setDeleting(false);
    }
  }, [visible]);

  const availableRewards = rewards.filter((r) => r.status === 'available').length;

  async function handleDelete() {
    setDeleting(true);
    const { error } = await deleteAccount(reason);
    if (error) {
      setDeleting(false);
      Alert.alert('Error', error);
      return;
    }
    // On success the app's own auth listener swaps to the sign-in screen —
    // nothing further to do here.
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>Delete Account</Text>
          <View style={{ width: 32 }} />
        </View>

        {step === 'reason' ? (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.heading}>We're sorry to see you go</Text>
            <Text style={styles.sub}>Why are you deleting your account?</Text>

            {REASONS.map((r) => (
              <Pressable key={r} style={styles.reasonRow} onPress={() => setReason(r)}>
                <View style={[styles.radio, reason === r && styles.radioSelected]}>
                  {reason === r && <View style={styles.radioDot} />}
                </View>
                <Text style={styles.reasonText}>{r}</Text>
              </Pressable>
            ))}

            <Pressable
              style={[styles.nextButton, !reason && styles.nextButtonDisabled]}
              onPress={() => setStep('confirm')}
              disabled={!reason}
            >
              <Text style={styles.nextButtonText}>Next</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.heading}>Are you sure?</Text>
            <Text style={styles.sub}>
              You currently have {stamps} stamps and {availableRewards} reward
              {availableRewards === 1 ? '' : 's'} available.
            </Text>

            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                Deleting your account is permanent. All your personal data, stamps, and rewards
                will be permanently removed and cannot be recovered.
              </Text>
            </View>

            <Pressable
              style={[styles.deleteButton, deleting && styles.deleteButtonDisabled]}
              onPress={handleDelete}
              disabled={deleting}
            >
              {deleting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.deleteButtonText}>Delete Account</Text>
              )}
            </Pressable>

            <Pressable style={styles.cancelLink} onPress={() => setStep('reason')} disabled={deleting}>
              <Text style={styles.cancelLinkText}>Go back</Text>
            </Pressable>
          </ScrollView>
        )}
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
  heading: { fontSize: 20, fontWeight: '800', color: colors.brown, marginBottom: 8 },
  sub: { fontSize: 13, color: colors.muted, lineHeight: 19, marginBottom: 20 },
  reasonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.beige,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.red },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.red },
  reasonText: { fontSize: 14, color: colors.brown, flex: 1 },
  nextButton: {
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 28,
  },
  nextButtonDisabled: { backgroundColor: '#e7d3d3' },
  nextButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  warningBox: {
    backgroundColor: '#fff6f6',
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: 14,
    padding: 16,
    marginBottom: 28,
  },
  warningText: { fontSize: 13, color: colors.red, lineHeight: 19 },
  deleteButton: {
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  deleteButtonDisabled: { backgroundColor: '#e7d3d3' },
  deleteButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  cancelLink: { alignItems: 'center', marginTop: 18 },
  cancelLinkText: { fontSize: 13, color: colors.muted },
});

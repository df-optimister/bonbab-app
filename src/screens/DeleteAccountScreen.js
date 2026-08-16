import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';
import PasswordInput from '../components/PasswordInput';
import SubmitButton from '../components/SubmitButton';
import ModalScreen from '../components/ModalScreen';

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
  const [currentPassword, setCurrentPassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (visible) {
      setStep('reason');
      setReason(null);
      setCurrentPassword('');
      setDeleting(false);
    }
  }, [visible]);

  const availableRewards = rewards.filter((r) => r.status === 'available').length;

  async function handleDelete() {
    if (!currentPassword) {
      Alert.alert('Required', 'Please enter your current password to confirm.');
      return;
    }
    setDeleting(true);
    const { error, message } = await deleteAccount(reason, currentPassword);
    if (error === 'current_password_incorrect') {
      setDeleting(false);
      Alert.alert('Incorrect password', 'Your current password is incorrect.');
      return;
    }
    if (error) {
      setDeleting(false);
      Alert.alert('Error', message || error);
      return;
    }
    // On success the app's own auth listener swaps to the sign-in screen —
    // nothing further to do here.
  }

  return (
    <ModalScreen visible={visible} onClose={onClose} title="Delete Account">
      {step === 'reason' ? (
        <>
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

          <SubmitButton
            disabled={!reason}
            onPress={() => setStep('confirm')}
            label="Next"
            style={styles.nextButton}
          />
        </>
      ) : (
        <>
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

          <Text style={styles.fieldLabel}>Confirm your password</Text>
          <PasswordInput
            style={styles.input}
            placeholder="Current password"
            placeholderTextColor={colors.muted}
            value={currentPassword}
            onChangeText={setCurrentPassword}
            autoCapitalize="none"
          />

          <SubmitButton
            loading={deleting}
            onPress={handleDelete}
            label="Delete Account"
            style={styles.deleteButton}
          />

          <Pressable style={styles.cancelLink} onPress={() => setStep('reason')} disabled={deleting}>
            <Text style={styles.cancelLinkText}>Go back</Text>
          </Pressable>
        </>
      )}
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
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
  nextButton: { paddingVertical: 15, marginTop: 28 },
  warningBox: {
    backgroundColor: '#fff6f6',
    borderWidth: 1,
    borderColor: colors.red,
    borderRadius: 14,
    padding: 16,
    marginBottom: 28,
  },
  warningText: { fontSize: 13, color: colors.red, lineHeight: 19 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.cream,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.brown,
    marginBottom: 20,
  },
  deleteButton: { paddingVertical: 15 },
  cancelLink: { alignItems: 'center', marginTop: 18 },
  cancelLinkText: { fontSize: 13, color: colors.muted },
});

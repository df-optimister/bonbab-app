import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { COUNTRIES, DEFAULT_COUNTRY } from '../constants/countries';
import { useAppState } from '../context/AppStateContext';
import PasswordInput from '../components/PasswordInput';
import CountryPickerModal from '../components/CountryPickerModal';
import EmailPreferencesScreen from './EmailPreferencesScreen';
import TrackingAnalyticsScreen from './TrackingAnalyticsScreen';
import HelpScreen from './HelpScreen';
import TermsOfUseScreen from './TermsOfUseScreen';
import PrivacyStatementScreen from './PrivacyStatementScreen';
import DeleteAccountScreen from './DeleteAccountScreen';

const GENDER_OPTIONS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

export default function SettingsScreen({ visible, onClose }) {
  const {
    customerName,
    email,
    firstName,
    lastName,
    phone,
    country,
    address,
    gender,
    updateProfile,
    changePassword,
    changeEmail,
    signOut,
  } = useAppState();

  const [section, setSection] = useState(null); // null | 'personal' | 'email' | 'password'
  const [subScreen, setSubScreen] = useState(null); // null | 'emailPrefs' | 'tracking' | 'help' | 'terms' | 'privacy' | 'delete'

  // Personal info form
  const [editFirstName, setEditFirstName] = useState(firstName);
  const [editLastName, setEditLastName] = useState(lastName);
  const [editPhone, setEditPhone] = useState(phone);
  const [editCountry, setEditCountry] = useState(country);
  const [editAddress, setEditAddress] = useState(address);
  const [editGender, setEditGender] = useState(gender);
  const [savingProfile, setSavingProfile] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const editCountryFlag =
    COUNTRIES.find((c) => c.name === editCountry)?.flag ?? DEFAULT_COUNTRY.flag;

  // Email form
  const [newEmail, setNewEmail] = useState(email);
  const [emailPassword, setEmailPassword] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  // Re-sync edit fields whenever the sheet opens, so stale edits from a
  // previous open (then cancelled) don't linger.
  useEffect(() => {
    if (visible) {
      setSection(null);
      setEditFirstName(firstName);
      setEditLastName(lastName);
      setEditPhone(phone);
      setEditCountry(country);
      setEditAddress(address);
      setEditGender(gender);
      setNewEmail(email);
      setEmailPassword('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [visible, firstName, lastName, phone, country, address, gender, email]);

  async function handleSaveProfile() {
    if (!editFirstName.trim() || !editLastName.trim()) {
      Alert.alert('Required', 'First and last name cannot be empty.');
      return;
    }
    if (!editCountry.trim()) {
      Alert.alert('Required', 'Country cannot be empty.');
      return;
    }
    if (!editGender) {
      Alert.alert('Required', 'Please select a gender.');
      return;
    }
    setSavingProfile(true);
    const { error } = await updateProfile({
      firstName: editFirstName.trim(),
      lastName: editLastName.trim(),
      phone: editPhone.trim(),
      country: editCountry.trim(),
      address: editAddress.trim(),
      gender: editGender,
    });
    setSavingProfile(false);
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    Alert.alert('Saved', 'Your personal info has been updated.');
    setSection(null);
  }

  async function handleChangeEmail() {
    if (!emailPassword) {
      Alert.alert('Required', 'Please enter your current password.');
      return;
    }
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    if (trimmed === email.toLowerCase()) {
      Alert.alert('No change', 'That is already your current email.');
      return;
    }
    setSavingEmail(true);
    const { error } = await changeEmail(emailPassword, trimmed);
    setSavingEmail(false);
    if (error === 'current_password_incorrect') {
      Alert.alert('Incorrect password', 'Your current password is incorrect.');
      return;
    }
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    setSection(null);
    Alert.alert(
      'Confirm your new email',
      "We've sent a confirmation link to your new email address, and a notice to your current email. Click the link to complete the change, then sign in again.",
      [{ text: 'OK', onPress: () => { onClose(); signOut(); } }]
    );
  }

  async function handleChangePassword() {
    if (!currentPassword) {
      Alert.alert('Required', 'Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Too short', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    const { error } = await changePassword(currentPassword, newPassword);
    setSavingPassword(false);
    if (error === 'current_password_incorrect') {
      Alert.alert('Incorrect password', 'Your current password is incorrect.');
      return;
    }
    if (error) {
      Alert.alert('Error', error);
      return;
    }
    Alert.alert('Done', 'Password updated successfully.');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSection(null);
  }

  function toggleSection(name) {
    setSection((prev) => (prev === name ? null : name));
  }

  function confirmSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => { onClose(); signOut(); } },
    ]);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.pageTitle}>Settings</Text>

          <Text style={styles.name}>{customerName}</Text>
          <Text style={styles.email}>{email}</Text>

          <Text style={styles.sectionHeading}>Account</Text>

          {/* ── Personal Info row ── */}
          <Pressable style={styles.row} onPress={() => toggleSection('personal')}>
            <Text style={styles.rowLabel}>Personal Info</Text>
            <Text style={styles.rowChevron}>{section === 'personal' ? '⌄' : '›'}</Text>
          </Pressable>

          {section === 'personal' && (
            <View style={styles.panel}>
              <View style={styles.nameRow}>
                <TextInput
                  style={[styles.input, styles.nameInput]}
                  placeholder="First name"
                  placeholderTextColor={colors.muted}
                  value={editFirstName}
                  onChangeText={setEditFirstName}
                  autoCapitalize="words"
                />
                <TextInput
                  style={[styles.input, styles.nameInput]}
                  placeholder="Last name"
                  placeholderTextColor={colors.muted}
                  value={editLastName}
                  onChangeText={setEditLastName}
                  autoCapitalize="words"
                />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Phone"
                placeholderTextColor={colors.muted}
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
              />
              <Pressable
                style={[styles.input, styles.countryButton]}
                onPress={() => setShowCountryPicker(true)}
              >
                <Text style={styles.countryButtonText}>
                  {editCountryFlag} {editCountry || 'Select country'}
                </Text>
                <Text style={styles.rowChevron}>▾</Text>
              </Pressable>
              <TextInput
                style={styles.input}
                placeholder="Address"
                placeholderTextColor={colors.muted}
                value={editAddress}
                onChangeText={setEditAddress}
                autoCapitalize="words"
              />
              <Text style={styles.fieldLabel}>Gender</Text>
              <View style={styles.genderRow}>
                {GENDER_OPTIONS.map((option) => (
                  <Pressable
                    key={option}
                    style={[styles.genderChip, editGender === option && styles.genderChipActive]}
                    onPress={() => setEditGender(option)}
                  >
                    <Text
                      style={[
                        styles.genderChipText,
                        editGender === option && styles.genderChipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Pressable
                style={[styles.saveButton, savingProfile && styles.saveButtonDisabled]}
                onPress={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          )}

          {/* ── Change Email row ── */}
          <Pressable style={styles.row} onPress={() => toggleSection('email')}>
            <Text style={styles.rowLabel}>Change Email</Text>
            <Text style={styles.rowChevron}>{section === 'email' ? '⌄' : '›'}</Text>
          </Pressable>

          {section === 'email' && (
            <View style={styles.panel}>
              <Text style={styles.panelHint}>
                Current email: {email}
              </Text>
              <TextInput
                style={styles.input}
                placeholder="New email"
                placeholderTextColor={colors.muted}
                value={newEmail}
                onChangeText={setNewEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              <PasswordInput
                style={styles.input}
                placeholder="Current password"
                placeholderTextColor={colors.muted}
                value={emailPassword}
                onChangeText={setEmailPassword}
                autoCapitalize="none"
              />
              <Pressable
                style={[styles.saveButton, savingEmail && styles.saveButtonDisabled]}
                onPress={handleChangeEmail}
                disabled={savingEmail}
              >
                {savingEmail ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Send Confirmation Link</Text>
                )}
              </Pressable>
            </View>
          )}

          {/* ── Change Password row ── */}
          <Pressable style={styles.row} onPress={() => toggleSection('password')}>
            <Text style={styles.rowLabel}>Change Password</Text>
            <Text style={styles.rowChevron}>{section === 'password' ? '⌄' : '›'}</Text>
          </Pressable>

          {section === 'password' && (
            <View style={styles.panel}>
              <PasswordInput
                style={styles.input}
                placeholder="Current password"
                placeholderTextColor={colors.muted}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                autoCapitalize="none"
              />
              <PasswordInput
                style={styles.input}
                placeholder="New password (min. 6 characters)"
                placeholderTextColor={colors.muted}
                value={newPassword}
                onChangeText={setNewPassword}
                autoCapitalize="none"
              />
              <PasswordInput
                style={styles.input}
                placeholder="Confirm new password"
                placeholderTextColor={colors.muted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={handleChangePassword}
              />
              <Pressable
                style={[styles.saveButton, savingPassword && styles.saveButtonDisabled]}
                onPress={handleChangePassword}
                disabled={savingPassword}
              >
                {savingPassword ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Update Password</Text>
                )}
              </Pressable>
            </View>
          )}

          {/* ── Email Preferences row ── */}
          <Pressable style={styles.row} onPress={() => setSubScreen('emailPrefs')}>
            <Text style={styles.rowLabel}>Email Preferences</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>

          {/* ── Tracking & Analytics row ── */}
          <Pressable style={styles.row} onPress={() => setSubScreen('tracking')}>
            <Text style={styles.rowLabel}>Tracking & Analytics</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>

          <Text style={[styles.sectionHeading, styles.sectionHeadingSpaced]}>Help & Policies</Text>

          {/* ── Help row ── */}
          <Pressable style={styles.row} onPress={() => setSubScreen('help')}>
            <Text style={styles.rowLabel}>Help</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>

          {/* ── Terms of Use row ── */}
          <Pressable style={styles.row} onPress={() => setSubScreen('terms')}>
            <Text style={styles.rowLabel}>Terms of Use</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>

          {/* ── Privacy Statement row ── */}
          <Pressable style={styles.row} onPress={() => setSubScreen('privacy')}>
            <Text style={styles.rowLabel}>Privacy Statement</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>

          {/* ── Delete Account row ── */}
          <Pressable style={styles.row} onPress={() => setSubScreen('delete')}>
            <Text style={styles.rowLabel}>Delete Account</Text>
            <Text style={styles.rowChevron}>›</Text>
          </Pressable>

          <Pressable style={styles.signOutButton} onPress={confirmSignOut}>
            <Text style={styles.signOutButtonText}>Sign out</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>

      <EmailPreferencesScreen
        visible={subScreen === 'emailPrefs'}
        onClose={() => setSubScreen(null)}
      />
      <TrackingAnalyticsScreen
        visible={subScreen === 'tracking'}
        onClose={() => setSubScreen(null)}
        onOpenPrivacy={() => setSubScreen('privacy')}
      />
      <HelpScreen visible={subScreen === 'help'} onClose={() => setSubScreen(null)} />
      <TermsOfUseScreen visible={subScreen === 'terms'} onClose={() => setSubScreen(null)} />
      <PrivacyStatementScreen visible={subScreen === 'privacy'} onClose={() => setSubScreen(null)} />
      <DeleteAccountScreen visible={subScreen === 'delete'} onClose={() => setSubScreen(null)} />

      <CountryPickerModal
        visible={showCountryPicker}
        onClose={() => setShowCountryPicker(false)}
        onSelect={(item) => setEditCountry(item.name)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  topBar: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  backArrow: { fontSize: 32, color: colors.brown, fontWeight: '300' },
  content: { paddingHorizontal: 24, paddingBottom: 48 },
  pageTitle: { fontSize: 32, fontWeight: '800', color: colors.brown, marginBottom: 24 },
  name: { fontSize: 20, fontWeight: '800', color: colors.brown },
  email: { fontSize: 14, color: colors.muted, marginTop: 4, marginBottom: 28 },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.brown,
    marginBottom: 8,
  },
  sectionHeadingSpaced: { marginTop: 28 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.beige,
  },
  rowLabel: { fontSize: 15, color: colors.brown },
  rowChevron: { fontSize: 18, color: colors.muted },
  panel: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.beige,
  },
  nameRow: { flexDirection: 'row', gap: 8 },
  nameInput: { flex: 1 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  genderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  genderChip: {
    backgroundColor: colors.cream,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  genderChipActive: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  genderChipText: { fontSize: 13, color: colors.brown, fontWeight: '600' },
  genderChipTextActive: { color: '#fff' },
  countryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countryButtonText: { fontSize: 14, color: colors.brown },
  panelHint: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 10,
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
    marginBottom: 10,
  },
  saveButton: {
    backgroundColor: colors.red,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  saveButtonDisabled: { backgroundColor: '#e7d3d3' },
  saveButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  signOutButton: {
    borderWidth: 1.5,
    borderColor: colors.red,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 28,
  },
  signOutButtonText: { color: colors.red, fontSize: 15, fontWeight: '700' },
});

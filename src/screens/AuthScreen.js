import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '../lib/supabase';
import { colors } from '../constants/colors';
import { COUNTRIES, DEFAULT_COUNTRY } from '../constants/countries';
import { CONFIRM_EMAIL_REDIRECT } from '../constants/urls';
import PasswordInput from '../components/PasswordInput';
import CountryPickerModal from '../components/CountryPickerModal';

const RESET_PASSWORD_REDIRECT =
  'https://thunderous-peony-a3ce95.netlify.app/reset-password';

const GENDER_OPTIONS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];

export default function AuthScreen({ onLoginSuccess }) {
  const [mode, setMode] = useState('signin');

  // Shared
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Signup only
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedDial, setSelectedDial] = useState(DEFAULT_COUNTRY);
  const [country, setCountry] = useState(DEFAULT_COUNTRY.name);
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState(null);

  // Dial code picker modal
  const [showDialPicker, setShowDialPicker] = useState(false);
  const [dialSearch, setDialSearch] = useState('');

  // Country picker modal
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  // Forgot password modal
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const filteredCountries = dialSearch.trim()
    ? COUNTRIES.filter(
        (c) =>
          c.name.toLowerCase().includes(dialSearch.toLowerCase()) ||
          c.dial.includes(dialSearch)
      )
    : COUNTRIES;

  const countryFlag = COUNTRIES.find((c) => c.name === country)?.flag ?? DEFAULT_COUNTRY.flag;

  async function handleSignIn() {
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (error) {
      Alert.alert(
        'Sign in failed',
        error.message.includes('Invalid login credentials')
          ? 'Email or password is incorrect.'
          : error.message
      );
      return;
    }
    // 로그인 성공 → App.js에 이름 전달해서 스플래시 표시
    const name =
      data.user?.user_metadata?.first_name ||
      data.user?.user_metadata?.name ||
      '';
    onLoginSuccess(name);
  }

  async function handleSignUp() {
    if (!firstName.trim()) {
      Alert.alert('Required', 'Please enter your first name.');
      return;
    }
    if (!lastName.trim()) {
      Alert.alert('Required', 'Please enter your last name.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Password too short', 'Please use at least 6 characters.');
      return;
    }
    if (!phoneNumber.trim()) {
      Alert.alert('Required', 'Please enter your phone number.');
      return;
    }
    if (!country.trim()) {
      Alert.alert('Required', 'Please select your country.');
      return;
    }
    if (!address.trim()) {
      Alert.alert('Required', 'Please enter your address.');
      return;
    }
    if (!gender) {
      Alert.alert('Required', 'Please select your gender.');
      return;
    }
    setLoading(true);
    const phone = `${selectedDial.dial} ${phoneNumber.trim()}`;
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: CONFIRM_EMAIL_REDIRECT,
        data: {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          name: `${firstName.trim()} ${lastName.trim()}`,
          phone,
          country: country.trim(),
          address: address.trim(),
          gender,
        },
      },
    });
    if (error) {
      setLoading(false);
      Alert.alert(
        'Sign up failed',
        error.message.includes('already registered')
          ? 'An account with this email already exists. Please sign in.'
          : error.message
      );
      return;
    }

    // Supabase deliberately returns a "successful" response (no error) for an
    // email that's already registered, to avoid leaking which emails exist.
    // Its documented signal for this case: an empty `identities` array.
    if (data?.user?.identities?.length === 0) {
      setLoading(false);
      Alert.alert('Email already in use', 'An account with this email already exists. Please sign in instead.');
      return;
    }

    // 자동 로그인 차단 → 로그인 화면으로 전환
    await supabase.auth.signOut();
    setLoading(false);

    const savedEmail = email.trim().toLowerCase();
    setMode('signin');
    setEmail(savedEmail);
    setPassword('');
    setFirstName('');
    setLastName('');
    setPhoneNumber('');
    setSelectedDial(DEFAULT_COUNTRY);
    setCountry(DEFAULT_COUNTRY.name);
    setAddress('');
    setGender(null);

    Alert.alert(
      'Account created! 🎉',
      'Please sign in with your email and password.',
      [{ text: 'Sign In', style: 'default' }]
    );
  }

  function openForgotPassword() {
    setResetEmail(email.trim());
    setShowForgotPassword(true);
  }

  async function handleSendResetLink() {
    const trimmedEmail = resetEmail.trim().toLowerCase();
    if (!trimmedEmail) {
      Alert.alert('Required', 'Please enter your email address.');
      return;
    }
    setResetLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
      redirectTo: RESET_PASSWORD_REDIRECT,
    });
    setResetLoading(false);
    setShowForgotPassword(false);
    // Always show a generic success message, regardless of whether the
    // email is registered — avoids leaking which emails have accounts.
    Alert.alert(
      'Check your email',
      "If an account exists for that email, we've sent a password reset link."
    );
  }

  function switchMode() {
    setMode(mode === 'signin' ? 'signup' : 'signin');
    setPassword('');
    setFirstName('');
    setLastName('');
    setPhoneNumber('');
    setSelectedDial(DEFAULT_COUNTRY);
    setCountry(DEFAULT_COUNTRY.name);
    setAddress('');
    setGender(null);
    setDialSearch('');
  }

  const isSignIn = mode === 'signin';
  const canSubmit = isSignIn
    ? email.trim().length > 0 && password.length >= 6
    : firstName.trim().length > 0 &&
      lastName.trim().length > 0 &&
      email.trim().length > 0 &&
      password.length >= 6 &&
      phoneNumber.trim().length > 0 &&
      country.trim().length > 0 &&
      address.trim().length > 0 &&
      !!gender;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.inner}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.logo}>
            <Text style={styles.logoRed}>본밥 </Text>BONBAB
          </Text>

          <Text style={styles.heading}>
            {isSignIn ? 'Sign in to your\nloyalty card' : 'Create your\nloyalty card'}
          </Text>
          <Text style={styles.subheading}>
            {isSignIn
              ? 'Welcome back! Enter your details below.'
              : "Join BONBAB rewards — it's free."}
          </Text>

          {/* ── Signup-only: name ── */}
          {!isSignIn && (
            <View style={styles.nameRow}>
              <TextInput
                style={[styles.input, styles.nameInput]}
                placeholder="First name *"
                placeholderTextColor={colors.muted}
                value={firstName}
                onChangeText={setFirstName}
                autoCapitalize="words"
                returnKeyType="next"
              />
              <TextInput
                style={[styles.input, styles.nameInput]}
                placeholder="Last name *"
                placeholderTextColor={colors.muted}
                value={lastName}
                onChangeText={setLastName}
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>
          )}

          {/* ── Shared: email + password ── */}
          <TextInput
            style={styles.input}
            placeholder="Email *"
            placeholderTextColor={colors.muted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            returnKeyType="next"
          />
          <PasswordInput
            style={styles.input}
            placeholder="Password (min. 6 characters) *"
            placeholderTextColor={colors.muted}
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            returnKeyType={isSignIn ? 'done' : 'next'}
            onSubmitEditing={isSignIn ? handleSignIn : undefined}
          />

          {isSignIn && (
            <Pressable onPress={openForgotPassword} style={styles.forgotLink}>
              <Text style={styles.forgotLinkText}>Forgot password?</Text>
            </Pressable>
          )}

          {/* ── Signup-only: phone, country, address ── */}
          {!isSignIn && (
            <>
              <Text style={styles.sectionLabel}>Contact</Text>

              <View style={styles.phoneRow}>
                <Pressable
                  style={styles.dialButton}
                  onPress={() => { setDialSearch(''); setShowDialPicker(true); }}
                >
                  <Text style={styles.dialButtonText}>
                    {selectedDial.flag} {selectedDial.dial}
                  </Text>
                  <Text style={styles.dialCaret}>▾</Text>
                </Pressable>
                <TextInput
                  style={styles.phoneInput}
                  placeholder="Phone number *"
                  placeholderTextColor={colors.muted}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  keyboardType="phone-pad"
                  returnKeyType="next"
                />
              </View>

              <Text style={styles.sectionLabel}>Location</Text>

              <Pressable style={styles.countryButton} onPress={() => setShowCountryPicker(true)}>
                <Text style={styles.countryButtonText}>
                  {countryFlag} {country}
                </Text>
                <Text style={styles.dialCaret}>▾</Text>
              </Pressable>
              <TextInput
                style={styles.input}
                placeholder="Address *"
                placeholderTextColor={colors.muted}
                value={address}
                onChangeText={setAddress}
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={handleSignUp}
              />

              <Text style={styles.sectionLabel}>Gender *</Text>

              <View style={styles.genderRow}>
                {GENDER_OPTIONS.map((option) => (
                  <Pressable
                    key={option}
                    style={[styles.genderChip, gender === option && styles.genderChipActive]}
                    onPress={() => setGender(option)}
                  >
                    <Text
                      style={[
                        styles.genderChipText,
                        gender === option && styles.genderChipTextActive,
                      ]}
                    >
                      {option}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          <Pressable
            style={[styles.button, (!canSubmit || loading) && styles.buttonDisabled]}
            onPress={isSignIn ? handleSignIn : handleSignUp}
            disabled={!canSubmit || loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {isSignIn ? 'Sign In →' : 'Create Account →'}
              </Text>
            )}
          </Pressable>

          <Pressable onPress={switchMode} style={styles.switchLink}>
            <Text style={styles.switchLinkText}>
              {isSignIn
                ? "New customer? Create an account"
                : 'Already have an account? Sign in'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* ── Dial code picker modal ── */}
      <Modal
        visible={showDialPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowDialPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Select country code</Text>
            <TextInput
              style={styles.modalSearch}
              placeholder="Search country or code..."
              placeholderTextColor={colors.muted}
              value={dialSearch}
              onChangeText={setDialSearch}
              autoFocus
            />
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <Pressable
                  style={styles.dialItem}
                  onPress={() => {
                    setSelectedDial(item);
                    setShowDialPicker(false);
                  }}
                >
                  <Text style={styles.dialItemFlag}>{item.flag}</Text>
                  <Text style={styles.dialItemName}>{item.name}</Text>
                  <Text style={styles.dialItemCode}>{item.dial}</Text>
                </Pressable>
              )}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
            <Pressable
              onPress={() => setShowDialPicker(false)}
              style={styles.modalCancel}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* ── Country picker modal ── */}
      <CountryPickerModal
        visible={showCountryPicker}
        onClose={() => setShowCountryPicker(false)}
        onSelect={(item) => setCountry(item.name)}
      />

      {/* ── Forgot password modal ── */}
      <Modal
        visible={showForgotPassword}
        transparent
        animationType="slide"
        onRequestClose={() => setShowForgotPassword(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Reset your password</Text>
            <Text style={styles.forgotSubtext}>
              Enter your account email and we'll send you a link to set a new
              password.
            </Text>
            <TextInput
              style={styles.modalSearch}
              placeholder="Email"
              placeholderTextColor={colors.muted}
              value={resetEmail}
              onChangeText={setResetEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoFocus
            />
            <Pressable
              style={[styles.button, resetLoading && styles.buttonDisabled]}
              onPress={handleSendResetLink}
              disabled={resetLoading}
            >
              {resetLoading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Send Reset Link</Text>
              )}
            </Pressable>
            <Pressable
              onPress={() => setShowForgotPassword(false)}
              style={styles.modalCancel}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.cream },
  inner: { paddingHorizontal: 28, paddingTop: 32, paddingBottom: 48 },
  logo: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.brown,
    letterSpacing: 0.5,
    marginBottom: 36,
  },
  logoRed: { color: colors.red },
  heading: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.brown,
    lineHeight: 30,
    marginBottom: 8,
  },
  subheading: { fontSize: 13, color: colors.muted, marginBottom: 24 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: 8,
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: colors.brown,
    marginBottom: 10,
  },
  nameRow: { flexDirection: 'row', gap: 8 },
  nameInput: { flex: 1 },
  genderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 4 },
  genderChip: {
    backgroundColor: '#fff',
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
  phoneRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  dialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 12,
    paddingVertical: 13,
    gap: 4,
  },
  dialButtonText: { fontSize: 15, color: colors.brown },
  countryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 13,
    marginBottom: 10,
  },
  countryButtonText: { fontSize: 15, color: colors.brown },
  dialCaret: { fontSize: 11, color: colors.muted },
  phoneInput: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: colors.brown,
  },
  button: {
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: { backgroundColor: '#e7d3d3' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  switchLink: { alignItems: 'center', marginTop: 20 },
  switchLinkText: { color: colors.muted, fontSize: 13 },
  forgotLink: { alignItems: 'flex-end', marginBottom: 14 },
  forgotLinkText: { color: colors.red, fontSize: 13, fontWeight: '600' },
  forgotSubtext: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 18,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 40,
    maxHeight: '75%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brown,
    marginBottom: 14,
    textAlign: 'center',
  },
  modalSearch: {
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
  dialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  dialItemFlag: { fontSize: 22, width: 30 },
  dialItemName: { flex: 1, fontSize: 14, color: colors.brown },
  dialItemCode: { fontSize: 14, fontWeight: '700', color: colors.muted },
  separator: { height: 1, backgroundColor: colors.beige },
  modalCancel: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 12,
  },
  modalCancelText: { fontSize: 14, color: colors.muted },
});

import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';

export default function TermsOfUseScreen({ visible, onClose }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>Terms of Use</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.updated}>Last updated: 7 July 2026</Text>

          <Text style={styles.h2}>1. Acceptance of these Terms</Text>
          <Text style={styles.p}>
            By creating an account or using the BONBAB app, you agree to these Terms of Use. If
            you do not agree, please do not use the app.
          </Text>

          <Text style={styles.h2}>2. The Service</Text>
          <Text style={styles.p}>
            BONBAB provides a digital loyalty stamp card for purchases at BONBAB, 60 Fleet St,
            London. Stamps are earned by scanning a QR code in-store; 10 stamps (up to 2 per day)
            earn a Free Item reward, which expires 30 days after becoming available.
          </Text>

          <Text style={styles.h2}>3. Your Account</Text>
          <Text style={styles.p}>
            You must provide accurate information when creating an account and keep your login
            details secure. You are responsible for activity that happens under your account.
            One account per person — duplicate accounts created to gain extra stamps or rewards
            may be suspended.
          </Text>

          <Text style={styles.h2}>4. Fair Use</Text>
          <Text style={styles.p}>
            Stamps and rewards have no cash value, are non-transferable, and cannot be resold.
            BONBAB may adjust, pause, or end the loyalty programme, or any specific promotion, at
            any time — we'll do our best to give notice of material changes in the app.
          </Text>

          <Text style={styles.h2}>5. Termination</Text>
          <Text style={styles.p}>
            You may delete your account at any time from Settings → Help & Policies → Delete
            Account. We may suspend or terminate accounts that abuse the loyalty programme or
            violate these Terms.
          </Text>

          <Text style={styles.h2}>6. Disclaimer & Liability</Text>
          <Text style={styles.p}>
            The app is provided "as is". To the extent permitted by law, BONBAB is not liable for
            indirect or consequential losses arising from your use of the app. Nothing in these
            Terms limits liability that cannot be limited under UK law (e.g. for fraud or death or
            personal injury caused by negligence).
          </Text>

          <Text style={styles.h2}>7. Changes to these Terms</Text>
          <Text style={styles.p}>
            We may update these Terms from time to time. Continuing to use the app after an
            update means you accept the revised Terms.
          </Text>

          <Text style={styles.h2}>8. Governing Law</Text>
          <Text style={styles.p}>
            These Terms are governed by the laws of England and Wales.
          </Text>

          <Text style={styles.h2}>9. Contact</Text>
          <Text style={styles.p}>Questions about these Terms? Email bonbabp@gmail.com.</Text>

          <Text style={styles.disclaimer}>
            This is a template document and has not been reviewed by a lawyer. Review with legal
            counsel before relying on it for a public launch.
          </Text>
        </ScrollView>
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
  updated: { fontSize: 12, color: colors.muted, marginBottom: 18 },
  h2: { fontSize: 14, fontWeight: '800', color: colors.brown, marginTop: 16, marginBottom: 6 },
  p: { fontSize: 13, color: colors.muted, lineHeight: 20 },
  disclaimer: {
    fontSize: 11,
    color: colors.muted,
    fontStyle: 'italic',
    lineHeight: 16,
    marginTop: 28,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.beige,
  },
});

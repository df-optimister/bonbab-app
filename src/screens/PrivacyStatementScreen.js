import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';

export default function PrivacyStatementScreen({ visible, onClose }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>Privacy Statement</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.updated}>Last updated: 7 July 2026</Text>

          <Text style={styles.h2}>1. Who we are</Text>
          <Text style={styles.p}>
            BONBAB ("we", "us"), 60 Fleet St, London, is the data controller for the personal
            information collected through this app.
          </Text>

          <Text style={styles.h2}>2. What we collect</Text>
          <Text style={styles.p}>
            • Account details: name, email address, phone number, country, address and gender{'\n'}
            • Loyalty activity: stamps earned, rewards redeemed, and the branch visited{'\n'}
            • If you opt in under Tracking & Analytics: app usage and diagnostic data
          </Text>

          <Text style={styles.h2}>3. Why we use it</Text>
          <Text style={styles.p}>
            • To operate your loyalty account and issue/redeem stamps and rewards (necessary to
            provide the service you signed up for){'\n'}
            • To send you service emails (e.g. password resets) — always on{'\n'}
            • To send general or personalised marketing emails — only if you opt in under Email
            Preferences{'\n'}
            • To improve the app — only if you opt in under Tracking & Analytics{'\n'}
            • For internal analysis of contact details collected at signup (e.g. phone/address),
            used in aggregate to understand our customer base
          </Text>

          <Text style={styles.h2}>4. Who we share it with</Text>
          <Text style={styles.p}>
            We use the following processors to run the app — they only process data on our
            instructions:{'\n'}
            • Supabase — hosts our database and handles account login/authentication{'\n'}
            • SendGrid — delivers transactional and account-security emails{'\n\n'}
            We do not sell your personal data.
          </Text>

          <Text style={styles.h2}>5. How long we keep it</Text>
          <Text style={styles.p}>
            We keep your account data for as long as your account is active. If you delete your
            account (Settings → Help & Policies → Delete Account), your personal data and loyalty
            history are permanently removed, except for an anonymised record of your stated reason
            for leaving, which is not linked back to you.
          </Text>

          <Text style={styles.h2}>6. Your rights</Text>
          <Text style={styles.p}>
            Under UK GDPR you have the right to access, correct, delete, restrict, or export your
            personal data, and to object to or withdraw consent for any processing based on
            consent (e.g. marketing emails, analytics). Most of these can be done directly in
            Settings. For anything else, email bonbabp@gmail.com. You can also complain to the UK
            Information Commissioner's Office (ico.org.uk) at any time.
          </Text>

          <Text style={styles.h2}>7. Children</Text>
          <Text style={styles.p}>This app is not directed at children under 13.</Text>

          <Text style={styles.h2}>8. Changes to this notice</Text>
          <Text style={styles.p}>
            We may update this Privacy Statement from time to time; material changes will be
            noted in the app.
          </Text>

          <Text style={styles.h2}>9. Contact</Text>
          <Pressable onPress={() => Linking.openURL('mailto:bonbabp@gmail.com')}>
            <Text style={styles.link}>bonbabp@gmail.com</Text>
          </Pressable>

          <Text style={styles.disclaimer}>
            This is a template document and has not been reviewed by a lawyer. Review with legal
            counsel before relying on it for a public launch — in particular to confirm data
            processor server regions, retention periods, and any additional obligations under the
            Data (Use and Access) Act 2026.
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
  link: { fontSize: 13, fontWeight: '700', color: colors.red },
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

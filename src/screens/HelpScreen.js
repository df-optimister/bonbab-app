import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';

const SUPPORT_EMAIL = 'bonbabp@gmail.com';

export default function HelpScreen({ visible, onClose }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>Help</Text>
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.content}>
          <Text style={styles.body}>
            Have a question or running into an issue with the app? Reach out any time — we
            usually reply within a couple of business days.
          </Text>

          <Pressable onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>
            <Text style={styles.email}>{SUPPORT_EMAIL}</Text>
          </Pressable>
        </View>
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
  content: { paddingHorizontal: 24, paddingTop: 24 },
  body: { fontSize: 14, color: colors.muted, lineHeight: 21, marginBottom: 18 },
  email: { fontSize: 16, fontWeight: '700', color: colors.red },
});

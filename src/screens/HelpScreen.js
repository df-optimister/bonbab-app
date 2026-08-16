import { Linking, Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../constants/colors';
import ModalScreen from '../components/ModalScreen';

const SUPPORT_EMAIL = 'bonbabp@gmail.com';

export default function HelpScreen({ visible, onClose }) {
  return (
    <ModalScreen visible={visible} onClose={onClose} title="Help">
      <Text style={styles.body}>
        Have a question or running into an issue with the app? Reach out any time — we
        usually reply within a couple of business days.
      </Text>

      <Pressable onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)}>
        <Text style={styles.email}>{SUPPORT_EMAIL}</Text>
      </Pressable>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  body: { fontSize: 14, color: colors.muted, lineHeight: 21, marginBottom: 18 },
  email: { fontSize: 16, fontWeight: '700', color: colors.red },
});

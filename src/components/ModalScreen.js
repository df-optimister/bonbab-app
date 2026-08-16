import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';

// Shared shell for the app's full-screen "sub-modal" screens (Settings'
// Email Preferences/Tracking & Analytics/Help/Terms/Privacy/Delete Account).
// `footer` renders outside the scrollable content, still inside the
// SafeAreaView — for screens like EmailPreferencesScreen that need a
// persistent bottom action button.
export default function ModalScreen({ visible, onClose, title, children, footer, scroll = true }) {
  const Content = scroll ? ScrollView : View;
  const contentProps = scroll ? { contentContainerStyle: styles.content } : { style: styles.content };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <Text style={styles.topBarTitle}>{title}</Text>
          <View style={{ width: 32 }} />
        </View>
        <Content {...contentProps}>{children}</Content>
        {footer}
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
});

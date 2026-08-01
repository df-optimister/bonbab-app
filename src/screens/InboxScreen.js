import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function InboxScreen({ visible, onClose }) {
  const { notices, dismissNotice } = useAppState();

  function handleLongPress(notice) {
    Alert.alert(notice.title, 'Delete this notice?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => dismissNotice(notice.id) },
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
          <Text style={styles.pageTitle}>Inbox</Text>

          {notices.length === 0 ? (
            <Text style={styles.emptyNote}>
              No notices yet. Important updates and event announcements will show up here.
            </Text>
          ) : (
            notices.map((notice) => (
              <Pressable
                key={notice.id}
                style={styles.noticeCard}
                onLongPress={() => handleLongPress(notice)}
                delayLongPress={350}
              >
                <View style={styles.noticeHeader}>
                  <Text style={styles.noticeTag}>
                    {notice.type === 'event' ? 'EVENT' : 'NOTICE'}
                  </Text>
                  <Text style={styles.noticeDate}>{formatDate(notice.created_at)}</Text>
                </View>
                <Text style={styles.noticeTitle}>{notice.title}</Text>
                <Text style={styles.noticeBody}>{notice.body}</Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  topBar: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 4 },
  backArrow: { fontSize: 32, color: colors.brown, fontWeight: '300' },
  content: { paddingHorizontal: 24, paddingBottom: 48 },
  pageTitle: { fontSize: 32, fontWeight: '800', color: colors.brown, marginBottom: 24 },
  emptyNote: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 40,
    lineHeight: 20,
  },
  noticeCard: {
    backgroundColor: colors.cream,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.beige,
    padding: 16,
    marginBottom: 12,
  },
  noticeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  noticeTag: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.red,
    letterSpacing: 0.6,
  },
  noticeDate: { fontSize: 11, color: colors.muted },
  noticeTitle: { fontSize: 15, fontWeight: '700', color: colors.brown, marginBottom: 4 },
  noticeBody: { fontSize: 13, color: colors.muted, lineHeight: 18 },
});

import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';

const eventsData = [
  { badge: 'LIMITED', title: 'Double Stamp Weekend', sub: 'Sat 17 – Sun 18 May · All branches' },
  { title: 'New Menu Drop 🆕', sub: 'Spicy Tuna Bowl — now available', cta: 'View Menu →' },
  { title: 'Refer a Friend 🎁', sub: 'Get 2 bonus stamps each', cta: 'Share Code →' },
  { title: 'JUNG Festival Pop-Up 📍', sub: 'Catch us at the festival this weekend', cta: 'Get Directions →' },
];

export default function EventsScreen() {
  const { showToast } = useAppState();

  const handlePress = (event) => {
    const cleanTitle = event.title.replace(/[^\w\s&]/g, '').trim();
    showToast(`📣 ${cleanTitle} — noted!`);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Events &amp; Offers</Text>
      {eventsData.map((event, index) => (
        <Pressable key={index} style={styles.card} onPress={() => handlePress(event)}>
          {event.badge && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{event.badge}</Text>
            </View>
          )}
          <Text style={styles.cardTitle}>{event.title}</Text>
          <Text style={styles.cardSub}>{event.sub}</Text>
          {event.cta && <Text style={styles.cta}>{event.cta}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
  },
  title: {
    textAlign: 'center',
    fontWeight: '700',
    color: colors.brown,
    fontSize: 16,
    marginTop: 14,
    marginBottom: 18,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.red,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brown,
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 12,
    color: colors.muted,
  },
  cta: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.red,
    marginTop: 8,
  },
});

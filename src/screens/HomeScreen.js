import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';
import StampGrid from '../components/StampGrid';
import { STAMP_GOAL } from '../constants/loyalty';
import { useAppState } from '../context/AppStateContext';
import SettingsScreen from './SettingsScreen';
import InboxScreen from './InboxScreen';

const feedbackData = [
  { quote: '"Chicken was absolutely fire 🔥"', reply: "— That's our Yangnyeom — thank you!" },
  { quote: '"More seating please!"', reply: '— New seats added at Fleet St 🪑' },
];

export default function HomeScreen({ navigation }) {
  const { stamps, rewards, useReward } = useAppState();
  const [showSettings, setShowSettings] = useState(false);
  const [showInbox, setShowInbox] = useState(false);

  const ready = stamps >= STAMP_GOAL;
  const availableCount = rewards.filter((r) => r.status === 'available').length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoBadgeText}>본밥</Text>
          </View>
          <Text style={styles.brandName}>BONBAB</Text>
        </View>
        <View style={styles.headerRight}>
          {availableCount > 0 && (
            <View style={styles.notifBadge}>
              <Text style={styles.notifBadgeText}>{availableCount}</Text>
            </View>
          )}
          <Pressable onPress={() => setShowInbox(true)} hitSlop={10}>
            <Ionicons name="mail-outline" size={22} color={colors.brown} />
          </Pressable>
          <Pressable onPress={() => setShowSettings(true)} hitSlop={10}>
            <Ionicons name="settings-outline" size={22} color={colors.brown} />
          </Pressable>
        </View>
      </View>

      <InboxScreen visible={showInbox} onClose={() => setShowInbox(false)} />
      <SettingsScreen visible={showSettings} onClose={() => setShowSettings(false)} />

      <View style={styles.stampCard}>
        <Text style={styles.stampCardTitle}>Your Stamp Card</Text>
        <StampGrid filled={stamps} total={STAMP_GOAL} />
        <Text style={styles.progressText}>
          {stamps} / {STAMP_GOAL} stamps{ready ? ' · Free Item ready! 🎉' : ''}
        </Text>
        <Pressable
          style={[styles.primaryButton, !ready && styles.primaryButtonDisabled]}
          disabled={!ready}
          onPress={useReward}
        >
          <Text style={styles.primaryButtonText}>Use Free Item →</Text>
        </Pressable>
      </View>

      <View style={styles.feedbackSection}>
        <Text style={styles.sectionTitle}>Committed to Your Satisfaction</Text>
        {feedbackData.map((item, index) => (
          <View key={index} style={styles.feedbackCard}>
            <Text style={styles.feedbackQuote}>{item.quote}</Text>
            <Text style={styles.feedbackReply}>{item.reply}</Text>
          </View>
        ))}
      </View>

      <Pressable style={styles.eventBanner} onPress={() => navigation.navigate('Events')}>
        <Text style={styles.eventBannerTitle}>🎉 Double Stamp Weekend</Text>
        <Text style={styles.eventBannerSub}>This Sat–Sun only · Tap to learn more →</Text>
      </Pressable>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoBadge: {
    backgroundColor: colors.red,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  logoBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  brandName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.brown,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notifBadge: {
    backgroundColor: colors.red,
    borderRadius: 999,
    minWidth: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  notifBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  stampCard: {
    backgroundColor: colors.beige,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginTop: 12,
  },
  stampCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brown,
    marginBottom: 16,
  },
  progressText: {
    fontSize: 12,
    color: colors.muted,
    marginVertical: 14,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonDisabled: {
    backgroundColor: '#e7d3d3',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  feedbackSection: {
    marginTop: 22,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
    marginBottom: 10,
  },
  feedbackCard: {
    backgroundColor: '#fff',
    borderLeftWidth: 3,
    borderLeftColor: colors.red,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 8,
  },
  feedbackQuote: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brown,
  },
  feedbackReply: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  eventBanner: {
    marginTop: 18,
    backgroundColor: 'rgba(200,169,110,0.18)',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  eventBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
  },
  eventBannerSub: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
});

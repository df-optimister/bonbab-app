import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../constants/colors';
import StampGrid from '../components/StampGrid';
import { STAMP_GOAL } from '../constants/loyalty';
import { useAppState } from '../context/AppStateContext';

export default function RewardsScreen() {
  const { stamps, stampLog, rewards, lifetimeStamps, useReward } = useAppState();

  const ready = stamps >= STAMP_GOAL;
  const used = rewards.filter((r) => r.status === 'used').length;
  const pending = rewards.filter((r) => r.status === 'available').length;
  const showUseButton = pending > 0 || ready;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Stamps</Text>

      <View style={styles.stampCard}>
        <Text style={styles.stampCardTitle}>Stamp Tracker</Text>
        <StampGrid filled={stamps} total={STAMP_GOAL} />
        <Text style={styles.progressText}>
          {stamps} / {STAMP_GOAL} stamps{ready ? ' · Free Item ready! 🎉' : ''}
        </Text>
      </View>

      <View style={styles.stampLog}>
        {stampLog.length ? (
          stampLog.map((entry, index) => (
            <View key={index} style={styles.logItem}>
              <View style={styles.logIndex}>
                <Text style={styles.logIndexText}>{index + 1}</Text>
              </View>
              <View>
                <Text style={styles.logDate}>{entry.date}</Text>
                <Text style={styles.logBranch}>{entry.branch}</Text>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyNote}>No stamps yet. Scan a QR code to get started!</Text>
        )}
      </View>

      <Text style={styles.lifetimeNote}>
        Total stamps earned: <Text style={styles.lifetimeBold}>{lifetimeStamps}</Text> · {used} free items
        used · {pending} pending
      </Text>

      {showUseButton && (
        <Pressable style={styles.primaryButton} onPress={useReward}>
          <Text style={styles.primaryButtonText}>Use Reward →</Text>
        </Pressable>
      )}

      <Text style={styles.historyTitle}>Reward History</Text>

      {rewards.map((reward) => (
        <View
          key={reward.id}
          style={[styles.rewardItem, reward.status === 'available' && styles.rewardItemAvailable]}
        >
          <View>
            <Text style={styles.rewardName}>
              {reward.status === 'available' ? '🎁' : '✓'} {reward.name}
            </Text>
            <Text style={styles.rewardDate}>{reward.meta}</Text>
          </View>
          <View
            style={[
              styles.rewardStatus,
              reward.status === 'available' ? styles.rewardStatusAvailable : styles.rewardStatusUsed,
            ]}
          >
            <Text
              style={[
                styles.rewardStatusText,
                reward.status === 'available'
                  ? styles.rewardStatusTextAvailable
                  : styles.rewardStatusTextUsed,
              ]}
            >
              {reward.status === 'available' ? 'Available' : 'Used'}
            </Text>
          </View>
        </View>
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
  stampCard: {
    backgroundColor: colors.beige,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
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
    marginTop: 14,
  },
  stampLog: {
    marginTop: 14,
  },
  logItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  logIndex: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logIndexText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  logDate: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brown,
  },
  logBranch: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  emptyNote: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 14,
  },
  lifetimeNote: {
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
    marginVertical: 16,
  },
  lifetimeBold: {
    fontWeight: '700',
    color: colors.brown,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: colors.red,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  historyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
    marginTop: 22,
    marginBottom: 10,
  },
  rewardItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
  },
  rewardItemAvailable: {
    borderColor: colors.red,
    backgroundColor: '#fff6f6',
  },
  rewardName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brown,
  },
  rewardDate: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 2,
  },
  rewardStatus: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  rewardStatusUsed: {
    backgroundColor: '#eee',
  },
  rewardStatusAvailable: {
    backgroundColor: colors.red,
  },
  rewardStatusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  rewardStatusTextUsed: {
    color: '#999',
  },
  rewardStatusTextAvailable: {
    color: '#fff',
  },
});

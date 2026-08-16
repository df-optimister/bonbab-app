import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { useAppState } from '../context/AppStateContext';
import ModalScreen from '../components/ModalScreen';

export default function TrackingAnalyticsScreen({ visible, onClose, onOpenPrivacy }) {
  const { analyticsOptIn, updateAnalyticsOptIn } = useAppState();
  const [optIn, setOptIn] = useState(analyticsOptIn);

  useEffect(() => {
    if (visible) setOptIn(analyticsOptIn);
  }, [visible, analyticsOptIn]);

  function handleToggle(value) {
    setOptIn(value);
    updateAnalyticsOptIn(value);
  }

  return (
    <ModalScreen visible={visible} onClose={onClose} title="Tracking & Analytics">
      <Text style={styles.heading}>Get a more personalised BONBAB experience</Text>
      <Text style={styles.body}>
        Help BONBAB improve the app's performance and user experience by sharing diagnostics,
        usage data, and interactions. This is off by default — you can turn it on or off at
        any time, and it never affects your ability to earn or use stamps and rewards.
      </Text>

      <Pressable onPress={onOpenPrivacy}>
        <Text style={styles.link}>Privacy Statement ↗</Text>
      </Pressable>

      <View style={styles.row}>
        <Text style={styles.rowTitle}>Allow analytics & third-party sharing</Text>
        <Switch
          value={optIn}
          onValueChange={handleToggle}
          trackColor={{ false: colors.beige, true: colors.red }}
          thumbColor="#fff"
        />
      </View>
    </ModalScreen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 16, fontWeight: '800', color: colors.brown, marginBottom: 10 },
  body: { fontSize: 13, color: colors.muted, lineHeight: 19, marginBottom: 16 },
  link: { fontSize: 13, fontWeight: '700', color: colors.red, marginBottom: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: colors.beige,
    gap: 16,
  },
  rowTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.brown },
});

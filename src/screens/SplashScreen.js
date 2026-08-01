import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';

export default function SplashScreen({ name }) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.welcomeName}>
          {name ? `Hi ${name} 👋` : 'Welcome!'}
        </Text>
        <Text style={styles.welcomeSub}>Modern Korean Takeaway · Fleet St</Text>
      </View>
      <View style={styles.logoRow}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoBadgeText}>본밥</Text>
        </View>
        <Text style={styles.logoWord}>BONBAB</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brown,
    justifyContent: 'space-between',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeName: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.cream,
    marginVertical: 6,
  },
  welcomeSub: {
    fontSize: 12,
    color: colors.cream,
    opacity: 0.7,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 44,
  },
  logoBadge: {
    backgroundColor: colors.red,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  logoBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  logoWord: {
    color: colors.cream,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 1,
  },
});

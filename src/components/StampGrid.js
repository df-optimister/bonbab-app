import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';

export default function StampGrid({ filled = 0, total = 10, perRow = 5 }) {
  const rows = Math.ceil(total / perRow);

  return (
    <View>
      {Array.from({ length: rows }).map((_, row) => (
        <View key={row} style={[styles.row, row > 0 && styles.rowSpacing]}>
          {Array.from({ length: perRow }).map((_, col) => {
            const index = row * perRow + col + 1;
            const isFilled = index <= filled;
            return (
              <View key={col} style={[styles.stamp, isFilled && styles.stampFilled]}>
                {isFilled && <Text style={styles.check}>✓</Text>}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rowSpacing: {
    marginTop: 10,
  },
  stamp: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampFilled: {
    backgroundColor: colors.gold,
  },
  check: {
    color: '#fff',
    fontSize: 15,
  },
});

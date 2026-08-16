import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/colors';
import { GENDER_OPTIONS } from '../constants/gender';

export default function GenderPicker({ value, onChange, chipBackground = '#fff', style }) {
  return (
    <View style={[styles.genderRow, style]}>
      {GENDER_OPTIONS.map((option) => (
        <Pressable
          key={option}
          style={[
            styles.genderChip,
            { backgroundColor: chipBackground },
            value === option && styles.genderChipActive,
          ]}
          onPress={() => onChange(option)}
        >
          <Text style={[styles.genderChipText, value === option && styles.genderChipTextActive]}>
            {option}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  genderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genderChip: {
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.beige,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  genderChipActive: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  genderChipText: { fontSize: 13, color: colors.brown, fontWeight: '600' },
  genderChipTextActive: { color: '#fff' },
});

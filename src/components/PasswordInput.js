import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../constants/colors';

export default function PasswordInput({ style, ...props }) {
  const [visible, setVisible] = useState(false);
  const flat = StyleSheet.flatten(style) || {};
  const { color, fontSize, ...boxStyle } = flat;

  return (
    <View style={[styles.wrapper, boxStyle]}>
      <TextInput
        {...props}
        style={[styles.input, { color, fontSize }]}
        secureTextEntry={!visible}
      />
      <Pressable onPress={() => setVisible((v) => !v)} hitSlop={8}>
        <Text style={styles.toggleLabel}>{visible ? 'Hide' : 'Show'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    paddingVertical: 0,
  },
  toggleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    marginLeft: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});

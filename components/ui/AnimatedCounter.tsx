import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { Font, Brand } from '../../constants/theme';

interface AnimatedCounterProps {
  value: number;
  style?: TextStyle;
  digitStyle?: TextStyle;
  duration?: number;
  prefix?: string;
  suffix?: string;
}

function AnimatedDigit({ digit, index, total, style }: { digit: string; index: number; total: number; style?: TextStyle }) {
  const translateY = useSharedValue(20);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = (total - index) * 50;
    translateY.value = withDelay(delay, withSpring(0, { damping: 12, stiffness: 120, mass: 0.4 }));
    opacity.value = withDelay(delay, withSpring(1, { damping: 20, stiffness: 100 }));
  }, [digit]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[styles.digit, style, animStyle]}>
      {digit}
    </Animated.Text>
  );
}

export default function AnimatedCounter({
  value,
  style,
  prefix = '',
  suffix = '',
}: AnimatedCounterProps) {
  const digits = value.toString().split('');

  return (
    <View style={styles.container}>
      {prefix ? <Text style={[styles.digit, style]}>{prefix}</Text> : null}
      {digits.map((d, i) => (
        <AnimatedDigit key={`${i}-${d}`} digit={d} index={i} total={digits.length} style={style} />
      ))}
      {suffix ? <Text style={[styles.digit, style]}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  digit: {
    fontSize: 24,
    fontFamily: Font.bold,
    color: Brand.text,
  },
});

/**
 * NumberMorph — Animated digit transitions
 *
 * When a number changes (99 → 100), each digit slides/fades
 * instead of jumping. Used for like counts, stats, etc.
 *
 * This is the detail that screams "premium".
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Font, Brand } from '../../constants/theme';

interface NumberMorphProps {
  value: number;
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  prefix?: string;   // e.g. "$" or "+"
  suffix?: string;   // e.g. "k" or "%"
  duration?: number;  // animation duration ms
}

export default function NumberMorph({
  value,
  fontSize = 18,
  color = Brand.text,
  fontFamily = Font.bold,
  prefix = '',
  suffix = '',
  duration = 400,
}: NumberMorphProps) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const prevValue = useRef(value);
  const [displayValue, setDisplayValue] = React.useState(value);

  useEffect(() => {
    if (prevValue.current === value) return;

    const from = prevValue.current;
    const to = value;
    prevValue.current = value;

    animatedValue.setValue(0);
    Animated.timing(animatedValue, {
      toValue: 1,
      duration,
      useNativeDriver: false,
    }).start();

    // Interpolate through numbers
    const listener = animatedValue.addListener(({ value: progress }) => {
      const current = Math.round(from + (to - from) * progress);
      setDisplayValue(current);
    });

    return () => animatedValue.removeListener(listener);
  }, [value, duration]);

  const slideAnim = animatedValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -fontSize * 0.3, 0],
  });

  const opacityAnim = animatedValue.interpolate({
    inputRange: [0, 0.3, 0.7, 1],
    outputRange: [1, 0.5, 0.5, 1],
  });

  const formatted = formatNumber(displayValue);

  return (
    <Animated.Text
      style={[
        styles.text,
        {
          fontSize,
          color,
          fontFamily,
          transform: [{ translateY: slideAnim }],
          opacity: opacityAnim,
        },
      ]}
    >
      {prefix}{formatted}{suffix}
    </Animated.Text>
  );
}

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return n.toLocaleString();
}

const styles = StyleSheet.create({
  text: {
    includeFontPadding: false,
  },
});

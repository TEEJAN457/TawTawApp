import React, { useEffect } from 'react';
import { View, StyleSheet, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
} from 'react-native-reanimated';

interface CharacterRevealProps {
  text: string;
  style?: TextStyle;
  delay?: number;
  stagger?: number;
  springConfig?: { damping: number; stiffness: number; mass: number };
}

export default function CharacterReveal({
  text,
  style,
  delay = 0,
  stagger = 30,
  springConfig = { damping: 12, stiffness: 100, mass: 0.5 },
}: CharacterRevealProps) {
  return (
    <View style={styles.container}>
      {text.split('').map((char, i) => (
        <AnimChar
          key={`${i}-${char}`}
          char={char}
          index={i}
          delay={delay + i * stagger}
          springConfig={springConfig}
          style={style}
        />
      ))}
    </View>
  );
}

function AnimChar({
  char,
  index,
  delay,
  springConfig,
  style,
}: {
  char: string;
  index: number;
  delay: number;
  springConfig: { damping: number; stiffness: number; mass: number };
  style?: TextStyle;
}) {
  const translateY = useSharedValue(30);
  const opacity = useSharedValue(0);

  useEffect(() => {
    translateY.value = withDelay(delay, withSpring(0, springConfig));
    opacity.value = withDelay(delay, withSpring(1, { damping: 20, stiffness: 80 }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.Text style={[style, animStyle]}>
      {char === ' ' ? '\u00A0' : char}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});

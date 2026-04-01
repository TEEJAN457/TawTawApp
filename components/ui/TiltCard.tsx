import React from 'react';
import { ViewStyle, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

interface TiltCardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  intensity?: number;
  pressScale?: number;
  haptic?: boolean;
  onPress?: () => void;
}

const SPRING = { damping: 14, stiffness: 160, mass: 0.3 };

export default function TiltCard({
  children,
  style,
  intensity = 8,
  pressScale = 0.975,
  haptic = true,
  onPress,
}: TiltCardProps) {
  const rotateX = useSharedValue(0);
  const rotateY = useSharedValue(0);
  const scale = useSharedValue(1);

  const doHaptic = () => {
    if (haptic && Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const doPress = () => {
    onPress?.();
  };

  const pan = Gesture.Pan()
    .onBegin(() => {
      'worklet';
      scale.value = withSpring(pressScale, SPRING);
    })
    .onUpdate((e) => {
      'worklet';
      const nx = Math.max(-1, Math.min(1, (e.x - 160) / 160));
      const ny = Math.max(-1, Math.min(1, (e.y - 120) / 120));
      rotateY.value = nx * intensity;
      rotateX.value = -ny * intensity;
    })
    .onEnd(() => {
      'worklet';
      rotateX.value = withSpring(0, SPRING);
      rotateY.value = withSpring(0, SPRING);
      scale.value = withSpring(1, SPRING);
    })
    .onFinalize(() => {
      'worklet';
      rotateX.value = withSpring(0, SPRING);
      rotateY.value = withSpring(0, SPRING);
      scale.value = withSpring(1, SPRING);
    });

  const tap = Gesture.Tap()
    .onStart(() => {
      'worklet';
      scale.value = withSpring(pressScale, SPRING);
      runOnJS(doHaptic)();
    })
    .onEnd(() => {
      'worklet';
      scale.value = withSpring(1, SPRING);
      if (onPress) runOnJS(doPress)();
    });

  const composed = Gesture.Race(tap, pan);

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateX: `${rotateX.value}deg` },
      { rotateY: `${rotateY.value}deg` },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[style, animStyle]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

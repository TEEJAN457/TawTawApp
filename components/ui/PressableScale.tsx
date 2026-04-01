/**
 * PressableScale — Universal press feedback wrapper
 *
 * Every tappable element should scale down on press and bounce back.
 * This is the #1 detail that separates cheap from premium.
 *
 * Usage:
 *   <PressableScale onPress={handleTap}>
 *     <MyCard />
 *   </PressableScale>
 */

import React, { useCallback } from 'react';
import { Platform, ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';

interface PressableScaleProps {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  scaleDown?: number;       // how much to shrink (default 0.97)
  haptic?: boolean;         // enable haptic on press
  hapticStyle?: Haptics.ImpactFeedbackStyle;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

export default function PressableScale({
  children,
  onPress,
  onLongPress,
  scaleDown = 0.97,
  haptic = true,
  hapticStyle = Haptics.ImpactFeedbackStyle.Light,
  style,
  disabled = false,
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const pressed = useSharedValue(false);

  const doHaptic = useCallback(() => {
    if (haptic && Platform.OS !== 'web') {
      Haptics.impactAsync(hapticStyle);
    }
  }, [haptic, hapticStyle]);

  const doPress = useCallback(() => {
    if (!disabled && onPress) onPress();
  }, [onPress, disabled]);

  const doLongPress = useCallback(() => {
    if (!disabled && onLongPress) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
      onLongPress();
    }
  }, [onLongPress, disabled]);

  const gesture = Gesture.Tap()
    .maxDuration(10000)
    .onBegin(() => {
      'worklet';
      scale.value = withSpring(scaleDown, { damping: 15, stiffness: 400, mass: 0.2 });
      pressed.value = true;
    })
    .onFinalize(() => {
      'worklet';
      scale.value = withSpring(1, { damping: 12, stiffness: 200, mass: 0.3 });
      if (pressed.value) {
        runOnJS(doHaptic)();
        runOnJS(doPress)();
      }
      pressed.value = false;
    });

  const longPressGesture = Gesture.LongPress()
    .minDuration(500)
    .onStart(() => {
      'worklet';
      runOnJS(doLongPress)();
    });

  const composed = onLongPress
    ? Gesture.Race(gesture, longPressGesture)
    : gesture;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={composed}>
      <Animated.View style={[style, animatedStyle]}>
        {children}
      </Animated.View>
    </GestureDetector>
  );
}

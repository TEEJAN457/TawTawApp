import React from 'react';
import { View, Text, StyleSheet, Dimensions, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius } from '../../constants/theme';

const { width: SW } = Dimensions.get('window');
const ACTION_W = 80;
const SPRING = { damping: 18, stiffness: 180, mass: 0.4 };

interface SwipeActionProps {
  children: React.ReactNode;
  onAccept?: () => void;
  onDecline?: () => void;
  leftColor?: string;
  rightColor?: string;
  leftIcon?: string;
  rightIcon?: string;
  leftLabel?: string;
  rightLabel?: string;
}

export default function SwipeAction({
  children,
  onAccept,
  onDecline,
  leftColor = Brand.success,
  rightColor = '#E74C3C',
  leftIcon = 'checkmark-circle',
  rightIcon = 'close-circle',
  leftLabel = 'Accept',
  rightLabel = 'Decline',
}: SwipeActionProps) {
  const translateX = useSharedValue(0);

  const doHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  const doAccept = () => onAccept?.();
  const doDecline = () => onDecline?.();

  const pan = Gesture.Pan()
    .activeOffsetX([-15, 15])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      'worklet';
      translateX.value = Math.max(-ACTION_W * 2, Math.min(ACTION_W * 2, e.translationX));
    })
    .onEnd((e) => {
      'worklet';
      if (e.translationX > ACTION_W) {
        translateX.value = withSpring(ACTION_W * 2, SPRING);
        runOnJS(doHaptic)();
        runOnJS(doAccept)();
      } else if (e.translationX < -ACTION_W) {
        translateX.value = withSpring(-ACTION_W * 2, SPRING);
        runOnJS(doHaptic)();
        runOnJS(doDecline)();
      } else {
        translateX.value = withSpring(0, SPRING);
      }
    });

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const leftActionStyle = useAnimatedStyle(() => {
    const progress = interpolate(translateX.value, [0, ACTION_W * 2], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [{ scale: interpolate(progress, [0, 1], [0.5, 1], Extrapolation.CLAMP) }],
    };
  });

  const rightActionStyle = useAnimatedStyle(() => {
    const progress = interpolate(translateX.value, [-ACTION_W * 2, 0], [1, 0], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [{ scale: interpolate(progress, [0, 1], [0.5, 1], Extrapolation.CLAMP) }],
    };
  });

  return (
    <View style={styles.container}>
      {/* Left action (Accept) */}
      <Animated.View style={[styles.action, styles.leftAction, { backgroundColor: leftColor }, leftActionStyle]}>
        <Ionicons name={leftIcon as any} size={28} color="#FFFFFF" />
        <Text style={styles.actionLabel}>{leftLabel}</Text>
      </Animated.View>

      {/* Right action (Decline) */}
      <Animated.View style={[styles.action, styles.rightAction, { backgroundColor: rightColor }, rightActionStyle]}>
        <Ionicons name={rightIcon as any} size={28} color="#FFFFFF" />
        <Text style={styles.actionLabel}>{rightLabel}</Text>
      </Animated.View>

      {/* Content */}
      <GestureDetector gesture={pan}>
        <Animated.View style={contentStyle}>
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: BorderRadius.card,
  },
  action: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: ACTION_W * 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  leftAction: {
    left: 0,
    borderTopLeftRadius: BorderRadius.card,
    borderBottomLeftRadius: BorderRadius.card,
  },
  rightAction: {
    right: 0,
    borderTopRightRadius: BorderRadius.card,
    borderBottomRightRadius: BorderRadius.card,
  },
  actionLabel: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});

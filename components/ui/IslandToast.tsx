import React, { useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Platform, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withSequence,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius } from '../../constants/theme';

const { width: SW } = Dimensions.get('window');

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface IslandToastProps {
  visible: boolean;
  type?: ToastType;
  title: string;
  subtitle?: string;
  icon?: string;
  duration?: number;
  onHide?: () => void;
}

const COLORS: Record<ToastType, { bg: string; accent: string; icon: string }> = {
  success: { bg: '#0A2A1A', accent: Brand.success, icon: 'checkmark-circle' },
  error: { bg: '#2A0A0A', accent: '#E74C3C', icon: 'alert-circle' },
  info: { bg: '#0A1A2A', accent: '#3B82F6', icon: 'information-circle' },
  warning: { bg: '#2A1A0A', accent: Brand.accent, icon: 'warning' },
};

export default function IslandToast({
  visible,
  type = 'success',
  title,
  subtitle,
  icon,
  duration = 2500,
  onHide,
}: IslandToastProps) {
  const translateY = useSharedValue(-100);
  const scaleX = useSharedValue(0.6);
  const scaleY = useSharedValue(0.6);
  const opacity = useSharedValue(0);
  const width = useSharedValue(60);

  const config = COLORS[type];
  const iconName = icon || config.icon;

  const doHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      const style = type === 'error'
        ? Haptics.NotificationFeedbackType.Error
        : type === 'warning'
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success;
      Haptics.notificationAsync(style);
    }
  }, [type]);

  useEffect(() => {
    if (visible) {
      doHaptic();
      // Phase 1: Small pill drops down
      opacity.value = withSpring(1, { damping: 20, stiffness: 200 });
      translateY.value = withSpring(Platform.OS === 'ios' ? 50 : 30, { damping: 16, stiffness: 140, mass: 0.4 });
      scaleX.value = withSpring(1, { damping: 14, stiffness: 160, mass: 0.3 });
      scaleY.value = withSpring(1, { damping: 14, stiffness: 160, mass: 0.3 });
      width.value = withSpring(SW * 0.85, { damping: 16, stiffness: 120, mass: 0.5 });

      // Phase 2: Auto dismiss
      const timeout = setTimeout(() => {
        translateY.value = withSpring(-100, { damping: 20, stiffness: 200 });
        opacity.value = withTiming(0, { duration: 200 });
        scaleX.value = withSpring(0.8, { damping: 20, stiffness: 200 });
        width.value = withSpring(60, { damping: 20, stiffness: 200 });
        setTimeout(() => onHide?.(), 300);
      }, duration);

      return () => clearTimeout(timeout);
    }
  }, [visible]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { scaleX: scaleX.value },
      { scaleY: scaleY.value },
    ],
    opacity: opacity.value,
    width: width.value,
  }));

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <Animated.View style={[styles.island, { backgroundColor: config.bg }, containerStyle]}>
        <View style={[styles.iconCircle, { backgroundColor: config.accent + '25' }]}>
          <Ionicons name={iconName as any} size={20} color={config.accent} />
        </View>
        <View style={styles.textWrap}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 9999,
    alignItems: 'center',
  },
  island: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BorderRadius.full,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.6)',
  },
});

import React, { useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withDelay,
  interpolateColor,
  FadeIn,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius } from '../../constants/theme';
import { FLAME_LEVELS, FlameLevel } from '../../constants/reviews';

interface FlameRatingProps {
  value: FlameLevel | 0;
  onChange: (level: FlameLevel) => void;
  size?: 'sm' | 'md' | 'lg';
  readOnly?: boolean;
}

const SIZES = {
  sm: { flame: 24, label: 11, gap: 6 },
  md: { flame: 38, label: 14, gap: 10 },
  lg: { flame: 52, label: 18, gap: 14 },
};

// Single flame icon — animated
function Flame({
  index,
  active,
  level,
  size,
  onPress,
  readOnly,
}: {
  index: number;
  active: boolean;
  level: FlameLevel | 0;
  size: 'sm' | 'md' | 'lg';
  onPress: () => void;
  readOnly?: boolean;
}) {
  const scale = useSharedValue(1);
  const glow = useSharedValue(active ? 1 : 0);

  React.useEffect(() => {
    glow.value = withSpring(active ? 1 : 0, { damping: 15, stiffness: 150 });
    if (active) {
      scale.value = withSequence(
        withSpring(1.35, { damping: 8, stiffness: 300 }),
        withSpring(1, { damping: 12, stiffness: 200 }),
      );
    }
  }, [active]);

  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: 0.3 + glow.value * 0.7,
  }));

  const dims = SIZES[size];
  const flameDef = level > 0 ? FLAME_LEVELS[level - 1] : FLAME_LEVELS[0];
  const activeColor = active ? flameDef.color : '#C4BDB8';

  return (
    <TouchableOpacity
      onPress={() => {
        if (readOnly) return;
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      activeOpacity={readOnly ? 1 : 0.7}
      style={{ alignItems: 'center' }}
    >
      <Animated.View style={flameStyle}>
        <Text style={{ fontSize: dims.flame, textAlign: 'center' }}>
          {active ? '🔥' : '🔥'}
        </Text>
        {/* Color overlay for inactive flames — we gray them out with opacity */}
        {!active && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: Brand.background,
                opacity: 0.6,
                borderRadius: dims.flame,
              },
            ]}
            pointerEvents="none"
          />
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

export default function FlameRating({ value, onChange, size = 'lg', readOnly = false }: FlameRatingProps) {
  const dims = SIZES[size];
  const flameDef = value > 0 ? FLAME_LEVELS[value - 1] : null;

  const handlePress = useCallback((level: FlameLevel) => {
    if (Platform.OS !== 'web') {
      // Stronger haptic for higher flames
      if (level >= 4) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    }
    onChange(level);
  }, [onChange]);

  return (
    <View style={styles.container}>
      {/* Flame row */}
      <View style={[styles.flameRow, { gap: dims.gap }]}>
        {([1, 2, 3, 4, 5] as FlameLevel[]).map((level) => (
          <Flame
            key={level}
            index={level}
            active={value >= level}
            level={value}
            size={size}
            onPress={() => handlePress(level)}
            readOnly={readOnly}
          />
        ))}
      </View>

      {/* Level label */}
      {flameDef && !readOnly && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.labelWrap}>
          <View style={[styles.labelPill, { backgroundColor: flameDef.color + '18' }]}>
            <Text style={[styles.labelText, { color: flameDef.color, fontSize: dims.label }]}>
              {flameDef.label}
            </Text>
          </View>
        </Animated.View>
      )}

      {/* Read-only compact label */}
      {flameDef && readOnly && (
        <Text style={[styles.readOnlyLabel, { color: flameDef.color, fontSize: dims.label - 2 }]}>
          {flameDef.label}
        </Text>
      )}
    </View>
  );
}

// Compact inline flame display for profiles/cards
export function FlameDisplay({
  rating,
  size = 'sm',
}: {
  rating: number; // 0-5
  size?: 'sm' | 'md';
}) {
  if (rating === 0) return null;
  const level = Math.round(Math.min(5, Math.max(1, rating))) as FlameLevel;
  const flameDef = FLAME_LEVELS[level - 1];
  const fontSize = size === 'sm' ? 12 : 15;

  return (
    <View style={styles.displayRow}>
      <Text style={{ fontSize: fontSize + 2 }}>🔥</Text>
      <Text style={[styles.displayValue, { color: flameDef.color, fontSize }]}>
        {rating.toFixed(1)}
      </Text>
      <Text style={[styles.displayLevel, { color: flameDef.color + 'AA', fontSize: fontSize - 2 }]}>
        {flameDef.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  flameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    marginTop: 12,
    alignItems: 'center',
  },
  labelPill: {
    paddingHorizontal: 20,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  labelText: {
    fontFamily: Font.bold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  readOnlyLabel: {
    fontFamily: Font.semibold,
    marginTop: 4,
  },
  displayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  displayValue: {
    fontFamily: Font.bold,
  },
  displayLevel: {
    fontFamily: Font.semibold,
  },
});

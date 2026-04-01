import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withRepeat,
  withTiming,
  withSequence,
  withSpring,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Brand, Font } from '../../constants/theme';

const AnimatedCircle = ReAnimated.createAnimatedComponent(Circle);

const CATEGORY_COLORS: Record<string, string> = {
  hangout: Brand.hangout,
  ride: Brand.ride,
  tickets: Brand.tickets,
  event: Brand.event,
  service: Brand.service,
  activity: Brand.activity,
};

// Parse "2h left", "45m left", "10m left" → minutes remaining
function parseExpiresIn(str: string): number {
  const hMatch = str.match(/(\d+)\s*h/);
  const mMatch = str.match(/(\d+)\s*m/);
  let mins = 0;
  if (hMatch) mins += parseInt(hMatch[1]) * 60;
  if (mMatch) mins += parseInt(mMatch[1]);
  return mins || 60; // default 1h
}

function getTimeLabel(mins: number): string {
  if (mins >= 60) return `${Math.floor(mins / 60)}h`;
  return `${mins}m`;
}

interface BurningTimerProps {
  expiresIn: string;
  size?: number;
  strokeWidth?: number;
  category?: string;
  children?: React.ReactNode;
}

export default function BurningTimer({
  expiresIn,
  size = 72,
  strokeWidth = 3,
  category = 'hangout',
  children,
}: BurningTimerProps) {
  const mins = useMemo(() => parseExpiresIn(expiresIn), [expiresIn]);
  const maxMins = 24 * 60; // 24h max
  const progress = Math.min(mins / maxMins, 1);
  const isUrgent = mins <= 30;
  const isCritical = mins <= 10;

  // Determine ring color
  const ringColor = isCritical
    ? '#FF4444'
    : isUrgent
    ? Brand.warning
    : CATEGORY_COLORS[category] || Brand.primary;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  // Animated values
  const pulse = useSharedValue(1);
  const glow = useSharedValue(0);
  const flameY = useSharedValue(0);
  const shimmer = useSharedValue(0);
  const strokeDashoffset = useSharedValue(circumference * (1 - progress));

  useEffect(() => {
    // Smooth ring animation
    strokeDashoffset.value = withTiming(circumference * (1 - progress), {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });

    // Subtle shimmer on ring (always)
    shimmer.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );

    if (isUrgent) {
      // Pulsing scale
      const speed = isCritical ? 600 : 1200;
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: speed, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: speed, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      );
      // Glow intensity
      glow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: speed, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.3, { duration: speed, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      );
      // Flame bobbing
      flameY.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 400, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 400, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      );
    } else {
      pulse.value = 1;
      glow.value = 0;
    }
  }, [mins, isUrgent, isCritical]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0, 0.5], Extrapolation.CLAMP),
    transform: [
      { scale: interpolate(glow.value, [0, 1], [0.9, 1.15], Extrapolation.CLAMP) },
    ],
  }));

  const flameStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: flameY.value }],
  }));

  const animatedCircleProps = useAnimatedProps(() => ({
    strokeDashoffset: strokeDashoffset.value,
    strokeOpacity: interpolate(shimmer.value, [0, 0.5, 1], [0.8, 1, 0.8], Extrapolation.CLAMP),
  }));

  return (
    <View style={[styles.wrapper, { width: size, height: size }]}>
      {/* Glow ring (urgent only) */}
      {isUrgent && (
        <ReAnimated.View
          style={[
            styles.glowRing,
            {
              width: size + 12,
              height: size + 12,
              borderRadius: (size + 12) / 2,
              backgroundColor: ringColor,
            },
            glowStyle,
          ]}
        />
      )}

      <ReAnimated.View style={[styles.container, { width: size, height: size }, containerStyle]}>
        {/* SVG Ring */}
        <Svg width={size} height={size} style={styles.svg}>
          {/* Track */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress arc */}
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth + (isCritical ? 1 : 0)}
            fill="none"
            strokeDasharray={circumference}
            animatedProps={animatedCircleProps}
            strokeLinecap="round"
            rotation={-90}
            origin={`${center}, ${center}`}
          />
        </Svg>

        {/* Center content */}
        <View style={styles.center}>
          {children || (
            <Text
              style={[
                styles.timeText,
                {
                  fontSize: size * 0.22,
                  color: isUrgent ? ringColor : 'rgba(255,255,255,0.8)',
                },
              ]}
            >
              {getTimeLabel(mins)}
            </Text>
          )}
        </View>

        {/* Flame icon for urgent */}
        {isUrgent && (
          <ReAnimated.View style={[styles.flame, { top: -2 }, flameStyle]}>
            <View style={[styles.flameBg, { backgroundColor: ringColor }]}>
              <Ionicons
                name="flame"
                size={isCritical ? 14 : 12}
                color="#FFF"
              />
            </View>
          </ReAnimated.View>
        )}
      </ReAnimated.View>
    </View>
  );
}

// Compact version for inline use (next to text, in rows)
export function BurningTimerInline({
  expiresIn,
  category = 'hangout',
}: {
  expiresIn: string;
  category?: string;
}) {
  const mins = useMemo(() => parseExpiresIn(expiresIn), [expiresIn]);
  const isUrgent = mins <= 30;
  const isCritical = mins <= 10;
  const ringColor = isCritical
    ? '#FF4444'
    : isUrgent
    ? Brand.warning
    : CATEGORY_COLORS[category] || Brand.primary;

  const pulse = useSharedValue(1);

  useEffect(() => {
    if (isUrgent) {
      const speed = isCritical ? 500 : 900;
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: speed, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: speed, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      );
    }
  }, [isUrgent, isCritical]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <ReAnimated.View style={[styles.inlinePill, { borderColor: `${ringColor}33` }, animStyle]}>
      {isUrgent && (
        <Ionicons name="flame" size={10} color={ringColor} />
      )}
      <Text style={[styles.inlineText, { color: ringColor }]}>
        {getTimeLabel(mins)}
      </Text>
      {isCritical && (
        <View style={[styles.inlineDot, { backgroundColor: ringColor }]} />
      )}
    </ReAnimated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeText: {
    fontFamily: Font.bold,
    letterSpacing: -0.3,
  },
  glowRing: {
    position: 'absolute',
  },
  flame: {
    position: 'absolute',
    right: -2,
    alignItems: 'center',
  },
  flameBg: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1A0C14',
  },
  // Inline variant
  inlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
  },
  inlineText: {
    fontSize: 11,
    fontFamily: Font.bold,
    letterSpacing: 0.3,
  },
  inlineDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});

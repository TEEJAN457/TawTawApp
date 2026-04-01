import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import {
  Canvas,
  RoundedRect,
  LinearGradient as SkiaLinearGradient,
  vec,
  Mask,
  Rect,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  withDelay,
  withSequence,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';

// ─── SkiaButtonShine ────────────────────────────────────
// A diagonal light sweep that periodically glides across
// a button, like sunlight hitting a diamond. Place this as
// an overlay inside any button/card for a premium "catch".
//
// The shine pauses, then sweeps, then pauses again.
// ─────────────────────────────────────────────────────────

interface SkiaButtonShineProps {
  width: number;
  height: number;
  borderRadius?: number;
  delay?: number; // ms before first sweep
  interval?: number; // ms between sweeps
  style?: ViewStyle;
}

export function SkiaButtonShine({
  width,
  height,
  borderRadius = 16,
  delay = 2000,
  interval = 4000,
  style,
}: SkiaButtonShineProps) {
  const t = useSharedValue(0);

  React.useEffect(() => {
    // Simple repeating sweep — Reanimated only, no JS timers
    t.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 800, easing: Easing.out(Easing.ease) }),
          withDelay(interval - 800, withTiming(0, { duration: 0 }))
        ),
        -1,
        false
      )
    );
  }, [delay, interval]);

  // Shine band position — diagonal sweep left-to-right
  const shineStart = useDerivedValue(() => {
    const x = -width * 0.4 + t.value * (width * 1.8);
    return vec(x, 0);
  });

  const shineEnd = useDerivedValue(() => {
    const x = -width * 0.4 + t.value * (width * 1.8) + width * 0.3;
    return vec(x, height);
  });

  return (
    <Canvas
      style={[
        { width, height, position: 'absolute', top: 0, left: 0 },
        style,
      ]}
      pointerEvents="none"
    >
      <Mask
        mask={
          <RoundedRect x={0} y={0} width={width} height={height} r={borderRadius} color="white" />
        }
      >
        <Rect x={0} y={0} width={width} height={height}>
          <SkiaLinearGradient
            start={shineStart}
            end={shineEnd}
            colors={[
              'transparent',
              'rgba(255, 255, 255, 0.08)',
              'rgba(255, 255, 255, 0.2)',
              'rgba(255, 255, 255, 0.08)',
              'transparent',
            ]}
          />
        </Rect>
      </Mask>
    </Canvas>
  );
}

import React from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import {
  Canvas,
  Circle,
  Blur,
  Group,
  Rect,
  LinearGradient as SkiaLinearGradient,
  vec,
  Paint,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Brand } from '../../constants/theme';

// ─── SkiaAurora ─────────────────────────────────────────
// Northern lights / aurora borealis effect.
// Gorgeous organic light waves that drift and pulse
// across a dark background. Perfect for splash/welcome.
//
// Think: Apple's Dynamic Island glow × northern lights.
// ─────────────────────────────────────────────────────────

interface SkiaAuroraProps {
  width: number;
  height: number;
  style?: ViewStyle;
}

export function SkiaAurora({ width, height, style }: SkiaAuroraProps) {
  // Multiple phase offsets for organic motion
  const t1 = useSharedValue(0);
  const t2 = useSharedValue(0);
  const t3 = useSharedValue(0);
  const t4 = useSharedValue(0);
  const pulse = useSharedValue(0);

  React.useEffect(() => {
    t1.value = withRepeat(
      withTiming(1, { duration: 8000, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
    t2.value = withRepeat(
      withTiming(1, { duration: 11000, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
    t3.value = withRepeat(
      withTiming(1, { duration: 6500, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
    t4.value = withRepeat(
      withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
    pulse.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
  }, []);

  // Aurora wave 1 — large Bordeaux sweep
  const w1x = useDerivedValue(() => width * 0.2 + t1.value * width * 0.6);
  const w1y = useDerivedValue(() => height * 0.25 + t2.value * height * 0.15);
  const w1r = useDerivedValue(() => width * 0.35 + pulse.value * width * 0.08);

  // Aurora wave 2 — pink/rose drift
  const w2x = useDerivedValue(() => width * 0.7 - t2.value * width * 0.4);
  const w2y = useDerivedValue(() => height * 0.35 + t3.value * height * 0.12);
  const w2r = useDerivedValue(() => width * 0.28 + pulse.value * width * 0.05);

  // Aurora wave 3 — gold accent highlight
  const w3x = useDerivedValue(() => width * 0.5 + t3.value * width * 0.3);
  const w3y = useDerivedValue(() => height * 0.2 + t4.value * height * 0.2);
  const w3r = useDerivedValue(() => width * 0.22 + pulse.value * width * 0.06);

  // Aurora wave 4 — deep purple undertone
  const w4x = useDerivedValue(() => width * 0.3 + t4.value * width * 0.35);
  const w4y = useDerivedValue(() => height * 0.45 - t1.value * height * 0.15);
  const w4r = useDerivedValue(() => width * 0.3 + pulse.value * width * 0.04);

  // Pulse opacity for breathing effect
  const breatheOpacity = useDerivedValue(() => 0.35 + pulse.value * 0.15);

  return (
    <Canvas style={[StyleSheet.absoluteFill, { width, height }, style]}>
      {/* Dark base */}
      <Rect x={0} y={0} width={width} height={height} color="#0B0A14" />

      {/* Aurora waves — 3 blobs, moderate blur for perf */}
      <Group opacity={breatheOpacity}>
        <Circle cx={w1x} cy={w1y} r={w1r} color={Brand.primaryDark + 'CC'}>
          <Blur blur={40} />
        </Circle>

        <Circle cx={w2x} cy={w2y} r={w2r} color={Brand.pink + 'AA'}>
          <Blur blur={35} />
        </Circle>

        <Circle cx={w3x} cy={w3y} r={w3r} color={Brand.accent + '77'}>
          <Blur blur={30} />
        </Circle>
      </Group>

      {/* Subtle top-down vignette */}
      <Rect x={0} y={0} width={width} height={height}>
        <SkiaLinearGradient
          start={vec(0, 0)}
          end={vec(0, height)}
          colors={['transparent', 'rgba(11, 10, 20, 0.3)', 'rgba(11, 10, 20, 0.7)']}
        />
      </Rect>
    </Canvas>
  );
}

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
  BlendMode,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Brand } from '../../constants/theme';

// ─── SkiaMeshGradient ───────────────────────────────────
// Organic, slowly drifting color blobs that create a
// premium "mesh gradient" effect. Think Apple keynote
// backgrounds or Stripe's website.
//
// Use on hero headers, profile backgrounds, welcome screen.
// ─────────────────────────────────────────────────────────

interface SkiaMeshGradientProps {
  width: number;
  height: number;
  colors?: string[];
  style?: ViewStyle;
  speed?: 'slow' | 'medium' | 'fast';
  intensity?: number; // blob opacity, 0-1
}

export function SkiaMeshGradient({
  width,
  height,
  colors,
  style,
  speed = 'slow',
  intensity = 0.5,
}: SkiaMeshGradientProps) {
  const blobColors = colors || [
    Brand.primaryLight + 'AA',
    Brand.pink + '88',
    Brand.accent + '66',
    Brand.primaryDark + '55',
  ];

  const duration = speed === 'fast' ? 4000 : speed === 'medium' ? 7000 : 12000;

  const t1 = useSharedValue(0);
  const t2 = useSharedValue(0);
  const t3 = useSharedValue(0);

  React.useEffect(() => {
    t1.value = withRepeat(
      withTiming(1, { duration, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
    t2.value = withRepeat(
      withTiming(1, { duration: duration * 1.3, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
    t3.value = withRepeat(
      withTiming(1, { duration: duration * 0.8, easing: Easing.inOut(Easing.ease) }),
      -1, true
    );
  }, []);

  // Blob positions drift organically
  const blob1X = useDerivedValue(() => width * 0.25 + t1.value * width * 0.3);
  const blob1Y = useDerivedValue(() => height * 0.3 + t2.value * height * 0.2);

  const blob2X = useDerivedValue(() => width * 0.65 - t2.value * width * 0.25);
  const blob2Y = useDerivedValue(() => height * 0.5 + t1.value * height * 0.25);

  const blob3X = useDerivedValue(() => width * 0.4 + t3.value * width * 0.2);
  const blob3Y = useDerivedValue(() => height * 0.7 - t3.value * height * 0.3);

  const blob4X = useDerivedValue(() => width * 0.75 + t1.value * width * 0.15);
  const blob4Y = useDerivedValue(() => height * 0.2 + t3.value * height * 0.3);

  const blobR = Math.min(width, height) * 0.35;

  return (
    <Canvas style={[{ width, height, position: 'absolute' }, style]}>
      {/* Base warm fill */}
      <Rect x={0} y={0} width={width} height={height} color={Brand.background} />

      {/* Drifting color blobs — reduced blur for performance */}
      <Group opacity={intensity}>
        <Circle cx={blob1X} cy={blob1Y} r={blobR} color={blobColors[0]}>
          <Blur blur={blobR * 0.35} />
        </Circle>

        <Circle cx={blob2X} cy={blob2Y} r={blobR * 0.85} color={blobColors[1]}>
          <Blur blur={blobR * 0.3} />
        </Circle>

        <Circle cx={blob3X} cy={blob3Y} r={blobR * 0.7} color={blobColors[2]}>
          <Blur blur={blobR * 0.3} />
        </Circle>

        <Circle cx={blob4X} cy={blob4Y} r={blobR * 0.6} color={blobColors[3]}>
          <Blur blur={blobR * 0.25} />
        </Circle>
      </Group>
    </Canvas>
  );
}

// ─── Preset: Profile Hero Background ────────────────────
export function MeshGradientHero({ width, height }: { width: number; height: number }) {
  return (
    <SkiaMeshGradient
      width={width}
      height={height}
      colors={[
        Brand.primaryLight + 'BB',
        Brand.pink + '88',
        Brand.accent + '55',
        Brand.primaryDark + '99',
      ]}
      intensity={0.6}
      speed="slow"
    />
  );
}

// ─── Preset: Warm ambient background ────────────────────
export function MeshGradientAmbient({ width, height }: { width: number; height: number }) {
  return (
    <SkiaMeshGradient
      width={width}
      height={height}
      colors={[
        Brand.accent + '33',
        Brand.primaryLight + '22',
        Brand.pink + '18',
        Brand.accent + '28',
      ]}
      intensity={0.4}
      speed="slow"
    />
  );
}

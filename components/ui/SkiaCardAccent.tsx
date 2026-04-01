import React from 'react';
import { ViewStyle } from 'react-native';
import {
  Canvas,
  RoundedRect,
  LinearGradient as SkiaLinearGradient,
  vec,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Brand } from '../../constants/theme';

// ─── SkiaCardAccent ─────────────────────────────────────
// Animated flowing gradient line for the top of cards.
// The gradient slides left ↔ right giving a premium
// liquid-light effect. Replaces static LinearGradient accent.
// ─────────────────────────────────────────────────────────

interface SkiaCardAccentProps {
  width: number;
  height?: number;
  borderRadius?: number;
  colors?: string[];
  style?: ViewStyle;
}

export function SkiaCardAccent({
  width,
  height = 3,
  borderRadius = 1.5,
  colors,
  style,
}: SkiaCardAccentProps) {
  const gradientColors = colors || [Brand.primaryLight, Brand.pink, Brand.accent, Brand.primaryLight];

  const t = useSharedValue(0);

  React.useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, []);

  // Animated start/end points
  const startPt = useDerivedValue(() => {
    const x = -width * 0.3 + t.value * width * 0.3;
    return vec(x, 0);
  });

  const endPt = useDerivedValue(() => {
    const x = width * 0.7 + t.value * width * 0.3;
    return vec(x, 0);
  });

  return (
    <Canvas style={[{ width, height, position: 'absolute', top: 0, left: 0, zIndex: 2 }, style]}>
      <RoundedRect x={0} y={0} width={width} height={height} r={borderRadius}>
        <SkiaLinearGradient
          start={startPt}
          end={endPt}
          colors={gradientColors}
        />
      </RoundedRect>
    </Canvas>
  );
}

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import {
  Canvas,
  RoundedRect,
  LinearGradient as SkiaLinearGradient,
  vec,
  Rect,
  Group,
  Mask,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Brand, BorderRadius } from '../../constants/theme';

// ─── Premium Skia Shimmer ───────────────────────────────
// Replaces boring opacity-pulse skeletons with a gorgeous
// sweeping light effect — like polished marble catching light.
// ─────────────────────────────────────────────────────────

interface SkiaShimmerProps {
  width: number;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

const SHIMMER_COLORS = [
  'transparent',
  'rgba(255, 255, 255, 0.03)',
  'rgba(255, 255, 255, 0.12)',
  'rgba(255, 255, 255, 0.25)',
  'rgba(255, 255, 255, 0.12)',
  'rgba(255, 255, 255, 0.03)',
  'transparent',
];

export function SkiaShimmer({
  width,
  height,
  borderRadius = BorderRadius.md,
  style,
}: SkiaShimmerProps) {
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
  }, []);

  const w = typeof width === 'number' ? width : 200;

  // Animated start/end points for the shimmer gradient
  const shimmerStart = useDerivedValue(() => {
    const x = -w * 0.6 + progress.value * w * 1.6;
    return vec(x, 0);
  });

  const shimmerEndPt = useDerivedValue(() => {
    const x = -w * 0.6 + progress.value * w * 1.6 + w * 0.6;
    return vec(x, height);
  });

  return (
    <View style={[{ width: w, height, borderRadius, overflow: 'hidden', backgroundColor: Brand.border }, style]}>
      <Canvas style={{ width: w, height }}>
        {/* Base warm beige fill */}
        <RoundedRect x={0} y={0} width={w} height={height} r={borderRadius} color={Brand.border} />

        {/* Sweeping shimmer highlight */}
        <Group>
          <Mask
            mask={
              <RoundedRect x={0} y={0} width={w} height={height} r={borderRadius} color="white" />
            }
          >
            <Rect x={0} y={0} width={w} height={height}>
              <SkiaLinearGradient
                start={shimmerStart}
                end={shimmerEndPt}
                colors={SHIMMER_COLORS}
              />
            </Rect>
          </Mask>
        </Group>
      </Canvas>
    </View>
  );
}

// ─── Shimmer Card Preset ────────────────────────────────
export function ShimmerCard() {
  return (
    <View style={sStyles.card}>
      <View style={sStyles.header}>
        <SkiaShimmer width={44} height={44} borderRadius={22} />
        <View style={sStyles.headerText}>
          <SkiaShimmer width={120} height={14} borderRadius={7} />
          <SkiaShimmer width={80} height={10} borderRadius={5} style={{ marginTop: 6 }} />
        </View>
      </View>
      <SkiaShimmer width={280} height={16} borderRadius={8} style={{ marginTop: 16 }} />
      <SkiaShimmer width={200} height={16} borderRadius={8} style={{ marginTop: 8 }} />
      <SkiaShimmer width={320} height={200} borderRadius={16} style={{ marginTop: 16 }} />
      <View style={sStyles.actions}>
        <SkiaShimmer width={80} height={32} borderRadius={16} />
        <SkiaShimmer width={80} height={32} borderRadius={16} />
        <SkiaShimmer width={80} height={32} borderRadius={16} />
      </View>
    </View>
  );
}

// ─── Shimmer Story Circle ───────────────────────────────
export function ShimmerStoryCircle() {
  return (
    <View style={sStyles.storyCircle}>
      <SkiaShimmer width={64} height={64} borderRadius={32} />
      <SkiaShimmer width={48} height={10} borderRadius={5} style={{ marginTop: 6 }} />
    </View>
  );
}

const sStyles = StyleSheet.create({
  card: {
    backgroundColor: Brand.surface,
    padding: 16,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    marginLeft: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  storyCircle: {
    alignItems: 'center',
    width: 72,
  },
});

import React from 'react';
import { ViewStyle } from 'react-native';
import {
  Canvas,
  RoundedRect,
  LinearGradient as SkiaLinearGradient,
  vec,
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
import { Brand } from '../../constants/theme';

// ─── SkiaProgressBar ────────────────────────────────────
// Animated gradient progress bar with flowing shimmer.
// Used in story-detail for story timer, create wizard
// for step progress, etc.
// ─────────────────────────────────────────────────────────

interface SkiaProgressBarProps {
  progress: number; // 0-1
  width: number;
  height?: number;
  borderRadius?: number;
  colors?: string[];
  trackColor?: string;
  animated?: boolean;
  style?: ViewStyle;
}

export function SkiaProgressBar({
  progress,
  width,
  height = 4,
  borderRadius = 2,
  colors,
  trackColor,
  animated = true,
  style,
}: SkiaProgressBarProps) {
  const gradientColors = colors || [Brand.primaryLight, Brand.pink, Brand.accent];
  const track = trackColor || Brand.border;

  const shimmerT = useSharedValue(0);

  React.useEffect(() => {
    if (!animated) return;
    shimmerT.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
  }, [animated]);

  const fillWidth = Math.max(width * Math.min(progress, 1), borderRadius * 2);

  // Animated gradient start point
  const gradStart = useDerivedValue(() => {
    const offset = shimmerT.value * fillWidth * 0.4;
    return vec(offset, 0);
  });

  const gradEnd = useDerivedValue(() => {
    return vec(fillWidth, height);
  });

  // Shimmer highlight
  const shimmerStart = useDerivedValue(() => {
    const offset = shimmerT.value * fillWidth * 0.4;
    return vec(offset, 0);
  });

  const shimmerEnd = useDerivedValue(() => {
    const offset = shimmerT.value * fillWidth * 0.4;
    return vec(offset + fillWidth * 0.3, height);
  });

  return (
    <Canvas style={[{ width, height }, style]}>
      {/* Track */}
      <RoundedRect x={0} y={0} width={width} height={height} r={borderRadius} color={track} />

      {/* Filled portion with gradient */}
      <Mask
        mask={
          <RoundedRect x={0} y={0} width={fillWidth} height={height} r={borderRadius} color="white" />
        }
      >
        <RoundedRect x={0} y={0} width={fillWidth} height={height} r={borderRadius}>
          <SkiaLinearGradient
            start={gradStart}
            end={gradEnd}
            colors={gradientColors}
          />
        </RoundedRect>

        {/* Shimmer highlight sweep */}
        <RoundedRect x={0} y={0} width={fillWidth} height={height} r={borderRadius}>
          <SkiaLinearGradient
            start={shimmerStart}
            end={shimmerEnd}
            colors={[
              'transparent',
              'rgba(255,255,255,0.3)',
              'transparent',
            ]}
          />
        </RoundedRect>
      </Mask>
    </Canvas>
  );
}

import React from 'react';
import { Platform, ViewStyle } from 'react-native';
import {
  Canvas,
  Text as SkiaText,
  useFont,
  LinearGradient as SkiaLinearGradient,
  vec,
  Group,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Brand } from '../../constants/theme';

// ─── SkiaGradientText ───────────────────────────────────
// Animated gradient text — the gradient flows across the
// text like molten gold. Used for "TawTaw" branding,
// section headers, or any hero text that needs to POP.
//
// Requires a .ttf font file path for Skia's useFont.
// ─────────────────────────────────────────────────────────

interface SkiaGradientTextProps {
  text: string;
  fontSize: number;
  width: number;
  height?: number;
  font: ReturnType<typeof useFont>;
  colors?: string[];
  animate?: boolean;
  speed?: number; // ms for one cycle
  style?: ViewStyle;
}

export function SkiaGradientText({
  text,
  fontSize,
  width,
  height,
  font,
  colors,
  animate = true,
  speed = 3000,
  style,
}: SkiaGradientTextProps) {
  const gradientColors = colors || [
    Brand.primaryLight,
    Brand.accent,
    Brand.pink,
    Brand.primaryLight,
  ];

  const t = useSharedValue(0);
  const h = height || fontSize * 1.3;

  React.useEffect(() => {
    if (!animate) return;
    t.value = withRepeat(
      withTiming(1, { duration: speed, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [animate, speed]);

  const startPt = useDerivedValue(() => {
    const x = -width * 0.5 + t.value * width * 0.5;
    return vec(x, 0);
  });

  const endPt = useDerivedValue(() => {
    const x = width * 0.5 + t.value * width * 0.5;
    return vec(x, h);
  });

  if (!font) return null;

  // Measure text to center it
  const textWidth = font.measureText(text).width;
  const x = (width - textWidth) / 2;
  const y = fontSize; // baseline

  return (
    <Canvas style={[{ width, height: h }, style]}>
      <SkiaText x={x} y={y} text={text} font={font}>
        <SkiaLinearGradient
          start={startPt}
          end={endPt}
          colors={gradientColors}
        />
      </SkiaText>
    </Canvas>
  );
}

// ─── Static Gradient Text (no animation) ────────────────
export function SkiaStaticGradientText({
  text,
  fontSize,
  width,
  height,
  font,
  colors,
  style,
}: Omit<SkiaGradientTextProps, 'animate' | 'speed'>) {
  const gradientColors = colors || [Brand.primaryLight, Brand.accent];
  const h = height || fontSize * 1.3;

  if (!font) return null;

  const textWidth = font.measureText(text).width;
  const x = (width - textWidth) / 2;
  const y = fontSize;

  return (
    <Canvas style={[{ width, height: h }, style]}>
      <SkiaText x={x} y={y} text={text} font={font}>
        <SkiaLinearGradient
          start={vec(0, 0)}
          end={vec(width, h)}
          colors={gradientColors}
        />
      </SkiaText>
    </Canvas>
  );
}

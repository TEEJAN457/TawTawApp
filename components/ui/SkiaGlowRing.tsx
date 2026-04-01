import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import {
  Canvas,
  Circle,
  SweepGradient,
  vec,
  Group,
  Blur,
  BlurMask,
  Paint,
  Path,
  Skia,
} from '@shopify/react-native-skia';
import {
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Brand, Font } from '../../constants/theme';

// ─── SkiaGlowRing ──────────────────────────────────────
// Animated rotating gradient ring around avatars/story circles.
// A soft outer glow pulses while the gradient sweeps around.
// Use this for story circles that feel ALIVE.
//
// Drop-in replacement for BrandAvatar with showRing=true.
// ─────────────────────────────────────────────────────────

interface SkiaGlowRingProps {
  name: string;
  size?: number;
  imageUrl?: string;
  ringColors?: string[];
  glowColor?: string;
  animate?: boolean;
  style?: ViewStyle;
}

export default function SkiaGlowRing({
  name,
  size = 64,
  imageUrl,
  ringColors,
  glowColor,
  animate = true,
  style,
}: SkiaGlowRingProps) {
  const rotation = useSharedValue(0);
  const glowPulse = useSharedValue(0);

  const colors = ringColors || [Brand.primaryLight, Brand.accent, Brand.pink, Brand.primaryDark, Brand.primaryLight];
  const glow = glowColor || Brand.primaryLight;

  React.useEffect(() => {
    if (!animate) return;
    rotation.value = withRepeat(
      withTiming(2 * Math.PI, { duration: 3000, easing: Easing.linear }),
      -1,
      false
    );
    glowPulse.value = withRepeat(
      withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [animate]);

  const canvasSize = size + 12; // extra space for glow
  const center = canvasSize / 2;
  const outerR = size / 2;
  const ringWidth = 2.5;
  const innerR = outerR - ringWidth;

  // Animated rotation for sweep gradient origin
  const animatedRotation = useDerivedValue(() => rotation.value);
  const animatedGlowOpacity = useDerivedValue(() =>
    0.15 + glowPulse.value * 0.2
  );

  const initial = name.charAt(0).toUpperCase();
  const imgSize = size - 8;

  return (
    <View style={[{ width: canvasSize, height: canvasSize, alignItems: 'center', justifyContent: 'center' }, style]}>
      {/* Skia canvas for the animated ring + glow */}
      <Canvas style={StyleSheet.absoluteFill}>
        {/* Soft outer glow — low blur for perf */}
        <Circle cx={center} cy={center} r={outerR - 1} opacity={animatedGlowOpacity}>
          <Paint style="stroke" strokeWidth={4} color={glow}>
            <Blur blur={4} />
          </Paint>
        </Circle>

        {/* Gradient ring */}
        <Group
          transform={useDerivedValue(() => [
            { rotate: animatedRotation.value },
          ])}
          origin={vec(center, center)}
        >
          <Circle cx={center} cy={center} r={outerR - ringWidth / 2}>
            <Paint style="stroke" strokeWidth={ringWidth}>
              <SweepGradient c={vec(center, center)} colors={colors} />
            </Paint>
          </Circle>
        </Group>
      </Canvas>

      {/* Avatar content on top */}
      <View style={{
        width: imgSize,
        height: imgSize,
        borderRadius: imgSize / 2,
        overflow: 'hidden',
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#FFFFFF',
      }}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{ width: imgSize - 4, height: imgSize - 4, borderRadius: (imgSize - 4) / 2, alignSelf: 'center', marginTop: 0 }}
          />
        ) : (
          <View style={[gStyles.initials, { width: imgSize - 4, height: imgSize - 4, borderRadius: (imgSize - 4) / 2 }]}>
            <Text style={[gStyles.initialText, { fontSize: size * 0.32, color: Brand.primary }]}>
              {initial}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const gStyles = StyleSheet.create({
  initials: {
    backgroundColor: Brand.primaryLight + '18',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  initialText: {
    fontFamily: Font.bold,
    fontWeight: '700',
  },
});

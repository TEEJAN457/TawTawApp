import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Brand, BorderRadius } from '../../constants/theme';

interface ShimmerBorderProps {
  children: React.ReactNode;
  style?: ViewStyle;
  borderRadius?: number;
  borderWidth?: number;
  colors?: string[];
  duration?: number;
}

export default function ShimmerBorder({
  children,
  style,
  borderRadius = BorderRadius.card,
  borderWidth = 1.5,
  colors = [Brand.accent + '00', Brand.accent, Brand.primaryLight, Brand.accent + '00'],
  duration = 3000,
}: ShimmerBorderProps) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration, easing: Easing.linear }),
      -1,
      false,
    );
  }, []);

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View style={[{ borderRadius, overflow: 'hidden' }, style]}>
      {/* Rotating gradient behind */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            alignItems: 'center',
            justifyContent: 'center',
          },
          rotateStyle,
        ]}
      >
        <LinearGradient
          colors={colors as any}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: '200%',
            height: '200%',
          }}
        />
      </Animated.View>

      {/* Inner content with slight inset */}
      <View
        style={{
          margin: borderWidth,
          borderRadius: borderRadius - borderWidth,
          overflow: 'hidden',
          backgroundColor: 'rgba(255,255,255,0.08)',
        }}
      >
        {children}
      </View>
    </View>
  );
}

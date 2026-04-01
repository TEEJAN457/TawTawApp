import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Brand, Shadows } from '../../constants/theme';

interface BrandIconProps {
  name: keyof typeof Ionicons.glyphMap;
  size?: number;
  color?: string;
  bg?: string;
  variant?: 'squircle' | 'circle' | 'ghost';
  containerSize?: number;
  glow?: boolean;
  style?: ViewStyle;
}

/**
 * TawTaw Signature Icon
 *
 * Squircle container with soft gradient tint, inner highlight,
 * and subtle depth. Unique to TawTaw's design language.
 */
function BrandIcon({
  name,
  size = 20,
  color = Brand.primary,
  bg,
  variant = 'squircle',
  containerSize,
  glow = false,
  style,
}: BrandIconProps) {
  const cSize = containerSize || size * 2.2;
  const radius = variant === 'circle' ? cSize / 2 : cSize * 0.3;
  const bgColor = bg || color + '14';

  if (variant === 'ghost') {
    return (
      <View style={[{ alignItems: 'center', justifyContent: 'center' }, style]}>
        <Ionicons name={name} size={size} color={color} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.outer,
        {
          width: cSize,
          height: cSize,
          borderRadius: radius,
        },
        glow && { ...Shadows.colored(color) },
        style,
      ]}
    >
      {/* Base tint */}
      <View
        style={[
          styles.base,
          {
            width: cSize,
            height: cSize,
            borderRadius: radius,
            backgroundColor: bgColor,
          },
        ]}
      >
        {/* Inner highlight — subtle top shine */}
        <LinearGradient
          colors={['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.03)']}
          locations={[0, 0.5, 1]}
          style={[
            styles.innerHighlight,
            { borderRadius: radius },
          ]}
          pointerEvents="none"
        />

        {/* Subtle rim */}
        <View
          style={[
            styles.rim,
            {
              borderRadius: radius,
              borderColor: color + '18',
            },
          ]}
          pointerEvents="none"
        />

        <Ionicons name={name} size={size} color={color} />
      </View>
    </View>
  );
}

export default React.memo(BrandIcon);

/**
 * TawTaw Signature Icon with custom child (e.g. SVG CategoryIcon)
 */
export function BrandIconWrap({
  children,
  color = Brand.primary,
  bg,
  variant = 'squircle',
  containerSize = 44,
  glow = false,
  style,
}: {
  children: React.ReactNode;
  color?: string;
  bg?: string;
  variant?: 'squircle' | 'circle';
  containerSize?: number;
  glow?: boolean;
  style?: ViewStyle;
}) {
  const radius = variant === 'circle' ? containerSize / 2 : containerSize * 0.3;
  const bgColor = bg || color + '14';

  return (
    <View
      style={[
        styles.outer,
        {
          width: containerSize,
          height: containerSize,
          borderRadius: radius,
        },
        glow && { ...Shadows.colored(color) },
        style,
      ]}
    >
      <View
        style={[
          styles.base,
          {
            width: containerSize,
            height: containerSize,
            borderRadius: radius,
            backgroundColor: bgColor,
          },
        ]}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.7)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.03)']}
          locations={[0, 0.5, 1]}
          style={[styles.innerHighlight, { borderRadius: radius }]}
          pointerEvents="none"
        />
        <View
          style={[styles.rim, { borderRadius: radius, borderColor: color + '18' }]}
          pointerEvents="none"
        />
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
  },
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  innerHighlight: {
    ...StyleSheet.absoluteFillObject,
  },
  rim: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
  },
});

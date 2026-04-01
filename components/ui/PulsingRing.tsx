/**
 * PulsingRing — Animated gradient ring around avatars
 *
 * Shows "live" or "active" status with a breathing glow effect.
 * Used on story circles and online indicators.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { MotiView } from 'moti';
import { LinearGradient } from 'expo-linear-gradient';
import { Brand } from '../../constants/theme';

interface PulsingRingProps {
  size: number;
  active?: boolean;
  colors?: readonly [string, string, ...string[]];
  children: React.ReactNode;
}

export default function PulsingRing({
  size,
  active = true,
  colors = Brand.gradient,
  children,
}: PulsingRingProps) {
  const ringSize = size + 8;
  const glowSize = size + 20;

  return (
    <View style={[styles.container, { width: glowSize, height: glowSize }]}>
      {/* Outer pulsing glow */}
      {active && (
        <MotiView
          from={{ opacity: 0.6, scale: 0.95 }}
          animate={{ opacity: 0.15, scale: 1.15 }}
          transition={{
            type: 'timing',
            duration: 2000,
            loop: true,
          }}
          style={[
            styles.glow,
            {
              width: glowSize,
              height: glowSize,
              borderRadius: glowSize / 2,
              backgroundColor: colors[0],
            },
          ]}
        />
      )}

      {/* Gradient ring */}
      <LinearGradient
        colors={active ? colors : ['#555', '#444']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.ring,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
          },
        ]}
      >
        <View
          style={[
            styles.inner,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}
        >
          {children}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
  },
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  inner: {
    backgroundColor: Brand.background,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

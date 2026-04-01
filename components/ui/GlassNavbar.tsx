/**
 * GlassNavbar — Floating glass navigation bar (Expo Go compatible)
 */

import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Brand } from '../../constants/theme';
import ReAnimated, {
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';

const STATUS_H = Platform.OS === 'ios' ? 54 : 38;
const NAVBAR_CONTENT_H = 50;
export const GLASS_NAVBAR_HEIGHT = STATUS_H + NAVBAR_CONTENT_H + 8;

const SCROLL_END = 80;

interface GlassNavbarProps {
  scrollY: SharedValue<number>;
  children: React.ReactNode;
  dark?: boolean;
}

export default function GlassNavbar({ scrollY, children, dark = false }: GlassNavbarProps) {

  const glassOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, SCROLL_END], [0.7, 0.95], Extrapolation.CLAMP),
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    shadowOpacity: interpolate(scrollY.value, [0, SCROLL_END], [0.1, 0.35], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.wrapper} pointerEvents="box-none">
      <ReAnimated.View style={[styles.pill, shadowStyle]}>
        <ReAnimated.View style={[StyleSheet.absoluteFill, glassOpacity, { borderRadius: 22, overflow: 'hidden' }]}>
          {/* Base tint */}
          <View style={[StyleSheet.absoluteFill, {
            backgroundColor: dark ? 'rgba(30, 15, 22, 0.70)' : 'rgba(255, 255, 255, 0.70)',
          }]} />
          {/* Frost */}
          <LinearGradient
            colors={dark
              ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)', 'rgba(255,255,255,0.04)']
              : ['rgba(255,255,255,0.5)', 'rgba(255,255,255,0.2)', 'rgba(255,255,255,0.3)']
            }
            style={StyleSheet.absoluteFill}
          />
          {/* Top highlight */}
          <LinearGradient
            colors={dark
              ? ['rgba(255,255,255,0.12)', 'transparent']
              : ['rgba(255,255,255,0.7)', 'transparent']
            }
            start={{ x: 0.3, y: 0 }}
            end={{ x: 0.7, y: 0.5 }}
            style={[StyleSheet.absoluteFill, { height: '55%' }]}
            pointerEvents="none"
          />
        </ReAnimated.View>

        {/* Rim */}
        <View style={styles.rim} pointerEvents="none" />

        {/* Content */}
        <View style={styles.content}>
          {children}
        </View>
      </ReAnimated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: GLASS_NAVBAR_HEIGHT,
    zIndex: 100,
    paddingTop: STATUS_H,
    paddingHorizontal: 14,
  },
  pill: {
    height: NAVBAR_CONTENT_H,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
    elevation: 15,
  },
  rim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.25)',
    borderLeftColor: 'rgba(255,255,255,0.12)',
    borderRightColor: 'rgba(255,255,255,0.12)',
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
});

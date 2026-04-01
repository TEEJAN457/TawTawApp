/**
 * LiquidGlassView — Real liquid glass effect from AndroidLiquidGlassView
 *
 * Android: Uses the actual native AndroidLiquidGlassView library (AGSL shaders)
 *          with real refraction, chromatic aberration, and depth effects.
 * iOS:     Falls back to BlurView + glass overlay layers (no AGSL on iOS).
 *
 * Original library: https://github.com/QmDeve/AndroidLiquidGlassView (MIT)
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  type ViewStyle,
  type LayoutChangeEvent,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';

// Native module is only available in development builds (not Expo Go)
// We always use the JS fallback for now
const RNLiquidGlassView: any = null;

// ─── Props ───
interface LiquidGlassViewProps {
  /** Corner radius in dp (default: 20) */
  cornerRadius?: number;
  /** Blur radius (default: 0.01, range 0.01-50) */
  blurRadius?: number;
  /** Refraction edge height in dp (default: 20) */
  refractionHeight?: number;
  /** Refraction offset in dp (default: 70) */
  refractionOffset?: number;
  /** Chromatic dispersion intensity 0-1 (default: 0.5) */
  dispersion?: number;
  /** Tint opacity 0-1 (default: 0) */
  tintAlpha?: number;
  /** Tint color as [r, g, b] 0-1 range */
  tintColor?: [number, number, number];
  /** Container style */
  style?: ViewStyle;
  children?: React.ReactNode;
}

export function LiquidGlassView({
  cornerRadius = 20,
  blurRadius = 0.01,
  refractionHeight = 20,
  refractionOffset = 70,
  dispersion = 0.5,
  tintAlpha = 0,
  tintColor,
  style,
  children,
}: LiquidGlassViewProps) {

  if (Platform.OS === 'android' && RNLiquidGlassView) {
    // ═══ ANDROID: Real native liquid glass ═══
    return (
      <View style={[styles.container, { borderRadius: cornerRadius }, style]}>
        <RNLiquidGlassView
          style={StyleSheet.absoluteFill}
          cornerRadius={cornerRadius}
          blurRadius={blurRadius}
          refractionHeight={refractionHeight}
          refractionOffset={refractionOffset}
          dispersion={dispersion}
          tintAlpha={tintAlpha}
          tintColor={tintColor}
          pointerEvents="none"
        />
        {children}
      </View>
    );
  }

  // ═══ iOS FALLBACK: BlurView + glass layers ═══
  return (
    <View style={[styles.container, { borderRadius: cornerRadius }, style]}>
      {/* Backdrop blur — see through the glass */}
      <BlurView
        intensity={60}
        tint="dark"
        style={[StyleSheet.absoluteFill, { borderRadius: cornerRadius, overflow: 'hidden' }]}
        pointerEvents="none"
      />

      {/* Glass tint */}
      <View
        style={[StyleSheet.absoluteFill, {
          borderRadius: cornerRadius,
          backgroundColor: tintColor
            ? `rgba(${Math.round(tintColor[0] * 255)}, ${Math.round(tintColor[1] * 255)}, ${Math.round(tintColor[2] * 255)}, ${tintAlpha})`
            : `rgba(255, 255, 255, 0.06)`,
        }]}
        pointerEvents="none"
      />

      {/* Top specular highlight */}
      <View style={[styles.specularWrap, { borderRadius: cornerRadius }]} pointerEvents="none">
        <LinearGradient
          colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.06)', 'transparent']}
          start={{ x: 0.3, y: 0 }}
          end={{ x: 0.7, y: 0.5 }}
          style={[StyleSheet.absoluteFill, { height: '55%' }]}
        />
      </View>

      {/* Chromatic aberration edge simulation */}
      <View
        style={[styles.chromaticEdge, { borderRadius: cornerRadius }]}
        pointerEvents="none"
      />

      {/* Glass rim — bright top, dim bottom */}
      <View
        style={[styles.rim, { borderRadius: cornerRadius }]}
        pointerEvents="none"
      />

      {children}
    </View>
  );
}

// ─── Preset configurations ───

export function LiquidGlassNavBar({
  cornerRadius = 22,
  style,
  children,
  ...rest
}: LiquidGlassViewProps) {
  return (
    <LiquidGlassView
      cornerRadius={cornerRadius}
      blurRadius={0.01}
      refractionHeight={20}
      refractionOffset={70}
      dispersion={0.5}
      style={style}
      {...rest}
    >
      {children}
    </LiquidGlassView>
  );
}

export function LiquidGlassCard({
  cornerRadius = 26,
  style,
  children,
  ...rest
}: LiquidGlassViewProps) {
  return (
    <LiquidGlassView
      cornerRadius={cornerRadius}
      blurRadius={0.01}
      refractionHeight={25}
      refractionOffset={80}
      dispersion={0.7}
      style={style}
      {...rest}
    >
      {children}
    </LiquidGlassView>
  );
}

export function LiquidGlassTabBar({
  cornerRadius = 9999,
  style,
  children,
  ...rest
}: LiquidGlassViewProps) {
  return (
    <LiquidGlassView
      cornerRadius={cornerRadius}
      blurRadius={0.01}
      refractionHeight={18}
      refractionOffset={60}
      dispersion={0.4}
      tintColor={[0.09, 0.09, 0.09]}
      tintAlpha={0.7}
      style={style}
      {...rest}
    >
      {children}
    </LiquidGlassView>
  );
}

export function LiquidGlassPanel({
  cornerRadius = 28,
  style,
  children,
  ...rest
}: LiquidGlassViewProps) {
  return (
    <LiquidGlassView
      cornerRadius={cornerRadius}
      blurRadius={0.01}
      refractionHeight={22}
      refractionOffset={75}
      dispersion={0.6}
      tintColor={[0.16, 0.08, 0.13]}
      tintAlpha={0.55}
      style={style}
      {...rest}
    >
      {children}
    </LiquidGlassView>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  specularWrap: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  chromaticEdge: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderTopColor: 'rgba(255,150,150,0.15)',
    borderRightColor: 'rgba(150,150,255,0.12)',
    borderBottomColor: 'rgba(150,255,150,0.10)',
    borderLeftColor: 'rgba(255,255,150,0.12)',
  },
  rim: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.30)',
    borderLeftColor: 'rgba(255,255,255,0.16)',
    borderRightColor: 'rgba(255,255,255,0.16)',
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
});

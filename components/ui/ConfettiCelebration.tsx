import React, { useRef, useEffect } from 'react';
import { StyleSheet, View, Dimensions } from 'react-native';
import ConfettiCannon from 'react-native-confetti-cannon';
import { Brand } from '../../constants/theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// TawTaw brand confetti colors — Bordeaux, gold, rose, teal, warm tones
const CONFETTI_COLORS = [
  Brand.primary,      // Bordeaux
  Brand.primaryLight,  // Light bordeaux
  Brand.accent,       // Gold
  Brand.accentLight,  // Light gold
  Brand.pink,         // Rose
  Brand.success,      // Sage green
  Brand.hangout,      // Warm orange
  Brand.tickets,      // Purple
];

// ============================================
// CONFETTI BURST
// Center explosion — use on publish story, accept request
// ============================================
interface ConfettiBurstProps {
  trigger: boolean;
  count?: number;
  onComplete?: () => void;
}

export function ConfettiBurst({ trigger, count = 150, onComplete }: ConfettiBurstProps) {
  const confettiRef = useRef<ConfettiCannon>(null);

  useEffect(() => {
    if (trigger) {
      confettiRef.current?.start();
    }
  }, [trigger]);

  if (!trigger) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <ConfettiCannon
        ref={confettiRef}
        count={count}
        origin={{ x: SCREEN_WIDTH / 2, y: SCREEN_HEIGHT * 0.3 }}
        explosionSpeed={400}
        fallSpeed={3000}
        fadeOut
        colors={CONFETTI_COLORS}
        autoStart
        onAnimationEnd={onComplete}
      />
    </View>
  );
}

// ============================================
// CONFETTI RAIN
// Top-down rain — use on celebrations, milestones
// ============================================
interface ConfettiRainProps {
  trigger: boolean;
  count?: number;
  onComplete?: () => void;
}

export function ConfettiRain({ trigger, count = 200, onComplete }: ConfettiRainProps) {
  const confettiRef = useRef<ConfettiCannon>(null);

  useEffect(() => {
    if (trigger) {
      confettiRef.current?.start();
    }
  }, [trigger]);

  if (!trigger) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <ConfettiCannon
        ref={confettiRef}
        count={count}
        origin={{ x: SCREEN_WIDTH / 2, y: -20 }}
        explosionSpeed={200}
        fallSpeed={4000}
        fadeOut
        colors={CONFETTI_COLORS}
        autoStart
        onAnimationEnd={onComplete}
      />
    </View>
  );
}

// ============================================
// CONFETTI SIDES
// Dual-side burst — use on story creation success
// ============================================
interface ConfettiSidesProps {
  trigger: boolean;
  count?: number;
  onComplete?: () => void;
}

export function ConfettiSides({ trigger, count = 100, onComplete }: ConfettiSidesProps) {
  const leftRef = useRef<ConfettiCannon>(null);
  const rightRef = useRef<ConfettiCannon>(null);

  useEffect(() => {
    if (trigger) {
      leftRef.current?.start();
      rightRef.current?.start();
    }
  }, [trigger]);

  if (!trigger) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <ConfettiCannon
        ref={leftRef}
        count={count}
        origin={{ x: -10, y: SCREEN_HEIGHT * 0.5 }}
        explosionSpeed={350}
        fallSpeed={3500}
        fadeOut
        colors={CONFETTI_COLORS}
        autoStart
      />
      <ConfettiCannon
        ref={rightRef}
        count={count}
        origin={{ x: SCREEN_WIDTH + 10, y: SCREEN_HEIGHT * 0.5 }}
        explosionSpeed={350}
        fallSpeed={3500}
        fadeOut
        colors={CONFETTI_COLORS}
        autoStart
        onAnimationEnd={onComplete}
      />
    </View>
  );
}

/**
 * LikeButton — Instagram-style burst animation on like
 *
 * Features:
 * - Scale bounce on press
 * - Particle burst effect (6 dots fly outward)
 * - Color transition (gray → brand pink)
 * - Haptic feedback
 */

import React, { useState, useCallback } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { MotiView, AnimatePresence } from 'moti';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Brand } from '../../constants/theme';

interface LikeButtonProps {
  liked?: boolean;
  size?: number;
  onToggle?: (liked: boolean) => void;
  color?: string;
}

const PARTICLE_COLORS = [Brand.primary, Brand.pink, Brand.accent, '#FF6B8A', '#FFB347', Brand.primaryLight];

export default function LikeButton({
  liked: initialLiked = false,
  size = 26,
  onToggle,
  color = Brand.pink,
}: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked);
  const [showBurst, setShowBurst] = useState(false);
  const [key, setKey] = useState(0);

  const handlePress = useCallback(() => {
    const newLiked = !liked;
    setLiked(newLiked);
    onToggle?.(newLiked);

    if (newLiked) {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      setShowBurst(true);
      setKey(k => k + 1);
      setTimeout(() => setShowBurst(false), 600);
    } else {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  }, [liked, onToggle]);

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={1}
      style={[styles.container, { width: size * 2, height: size * 2 }]}
    >
      {/* Particle burst */}
      <AnimatePresence>
        {showBurst && (
          <View style={styles.burstContainer}>
            {PARTICLE_COLORS.map((pColor, i) => {
              const angle = (i / 6) * Math.PI * 2;
              const tx = Math.cos(angle) * size * 1.2;
              const ty = Math.sin(angle) * size * 1.2;

              return (
                <MotiView
                  key={`${key}-${i}`}
                  from={{ opacity: 1, scale: 1, translateX: 0, translateY: 0 }}
                  animate={{ opacity: 0, scale: 0.3, translateX: tx, translateY: ty }}
                  transition={{ type: 'timing', duration: 500 }}
                  style={[
                    styles.particle,
                    {
                      width: size * 0.2,
                      height: size * 0.2,
                      borderRadius: size * 0.1,
                      backgroundColor: pColor,
                    },
                  ]}
                />
              );
            })}
          </View>
        )}
      </AnimatePresence>

      {/* Heart icon */}
      <MotiView
        animate={{
          scale: liked ? [1, 1.35, 0.9, 1.1, 1] : 1,
        }}
        transition={{
          type: 'timing',
          duration: liked ? 400 : 150,
        }}
      >
        <Ionicons
          name={liked ? 'heart' : 'heart-outline'}
          size={size}
          color={liked ? color : 'rgba(255,255,255,0.7)'}
        />
      </MotiView>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
  },
});

import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CategoryIcon } from '../icons/CategoryIcons';
import { Brand, Font, BorderRadius, Shadows } from '../../constants/theme';
import { CATEGORIES } from '../../constants/categories';

interface CategoryBadgeProps {
  categoryId: string;
  variant?: 'subtle' | 'solid' | 'gradient';
  size?: 'sm' | 'md';
  showLabel?: boolean;
  style?: ViewStyle;
}

const COLORS: Record<string, { color: string; bg: string }> = {
  hangout: { color: Brand.hangout, bg: 'rgba(212, 118, 78, 0.12)' },
  ride: { color: Brand.ride, bg: 'rgba(140, 47, 70, 0.10)' },
  tickets: { color: Brand.tickets, bg: 'rgba(123, 82, 171, 0.12)' },
  event: { color: Brand.event, bg: 'rgba(194, 75, 110, 0.12)' },
  service: { color: Brand.service, bg: 'rgba(43, 138, 127, 0.12)' },
  activity: { color: Brand.activity, bg: 'rgba(200, 148, 42, 0.12)' },
};

function CategoryBadge({
  categoryId,
  variant = 'subtle',
  size = 'sm',
  showLabel = true,
  style,
}: CategoryBadgeProps) {
  const cat = CATEGORIES.find((c) => c.id === categoryId);
  const { color, bg } = COLORS[categoryId] || { color: Brand.primary, bg: 'rgba(140, 47, 70, 0.10)' };
  const iconSize = size === 'sm' ? 14 : 18;
  const sizeStyle = size === 'sm' ? styles.sm : styles.md;
  const squircleSize = size === 'sm' ? 26 : 32;

  if (variant === 'gradient' && cat) {
    return (
      <LinearGradient
        colors={cat.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.base, sizeStyle, styles.gradient, style]}
      >
        {/* Inner shine */}
        <LinearGradient
          colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0)']}
          style={styles.innerShine}
          pointerEvents="none"
        />
        <CategoryIcon category={categoryId} size={iconSize} color="#FFFFFF" />
        {showLabel && (
          <Text style={[styles.label, styles.gradientLabel, size === 'md' && styles.labelMd]}>
            {cat?.label?.toUpperCase()}
          </Text>
        )}
      </LinearGradient>
    );
  }

  if (variant === 'solid') {
    return (
      <View style={[styles.base, sizeStyle, { backgroundColor: color }, style]}>
        <CategoryIcon category={categoryId} size={iconSize} color="#FFFFFF" />
        {showLabel && (
          <Text style={[styles.label, styles.gradientLabel, size === 'md' && styles.labelMd]}>
            {cat?.label?.toUpperCase()}
          </Text>
        )}
      </View>
    );
  }

  // subtle (default) — TawTaw signature squircle icon + label
  return (
    <View style={[styles.base, sizeStyle, styles.subtleOuter, style]}>
      {/* Mini squircle icon container */}
      <View
        style={[
          styles.iconSquircle,
          {
            width: squircleSize,
            height: squircleSize,
            borderRadius: squircleSize * 0.3,
            backgroundColor: bg,
          },
        ]}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0.5)', 'rgba(255,255,255,0)']}
          style={[styles.squircleShine, { borderRadius: squircleSize * 0.3 }]}
          pointerEvents="none"
        />
        <CategoryIcon category={categoryId} size={iconSize} color={color} />
      </View>
      {showLabel && (
        <Text style={[styles.label, { color }, size === 'md' && styles.labelMd]}>
          {cat?.label?.toUpperCase()}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: BorderRadius.full,
  },
  sm: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    paddingRight: 10,
  },
  md: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    paddingRight: 14,
  },
  subtleOuter: {
    backgroundColor: Brand.surface,
    ...Shadows.sm,
  },
  gradient: {
    borderWidth: 0,
    overflow: 'hidden',
  },
  innerShine: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: BorderRadius.full,
  },
  iconSquircle: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  squircleShine: {
    ...StyleSheet.absoluteFillObject,
  },
  label: {
    fontSize: 10,
    fontFamily: Font.extrabold,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  labelMd: {
    fontSize: 12,
  },
  gradientLabel: {
    color: '#FFFFFF',
  },
});

export default React.memo(CategoryBadge);

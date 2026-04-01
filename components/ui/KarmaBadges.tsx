import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ReAnimated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { Brand, Font, BorderRadius } from '../../constants/theme';

// ─── Badge Definitions ───
export const BADGES: Record<
  string,
  { label: string; icon: string; color: string; description: string }
> = {
  good_host: {
    label: 'Good Host',
    icon: 'home',
    color: Brand.hangout,
    description: 'Hosted 10+ successful stories',
  },
  trusted_driver: {
    label: 'Trusted Driver',
    icon: 'car',
    color: Brand.ride,
    description: 'Safe rides, great reviews',
  },
  night_owl: {
    label: 'Night Owl',
    icon: 'moon',
    color: '#7B52AB',
    description: 'Active after midnight',
  },
  early_bird: {
    label: 'Early Bird',
    icon: 'sunny',
    color: Brand.activity,
    description: 'Morning person, always on time',
  },
  social_butterfly: {
    label: 'Social Butterfly',
    icon: 'people',
    color: Brand.event,
    description: 'Joined 20+ activities',
  },
  five_star: {
    label: '5-Star',
    icon: 'star',
    color: Brand.accent,
    description: 'Maintained perfect rating',
  },
  first_story: {
    label: 'First Story',
    icon: 'sparkles',
    color: Brand.primaryLight,
    description: 'Published first story',
  },
  streak_7: {
    label: '7-Day Streak',
    icon: 'flame',
    color: '#FF6B35',
    description: 'Active 7 days in a row',
  },
  verified: {
    label: 'Verified',
    icon: 'shield-checkmark',
    color: Brand.success,
    description: 'Identity verified',
  },
};

// ─── Single Badge (sm / md / lg) ───
export function KarmaBadge({
  badge,
  size = 'md',
  showLabel = true,
  delay = 0,
}: {
  badge: string;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  delay?: number;
}) {
  const data = BADGES[badge];
  if (!data) return null;

  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 200 });
  };
  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
  };

  if (size === 'sm') {
    return (
      <ReAnimated.View
        entering={FadeInUp.delay(delay).duration(400).springify()}
        style={animStyle}
      >
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut}>
          <View style={[styles.smBadge, { backgroundColor: data.color + '20', borderColor: data.color + '30' }]}>
            <Ionicons name={data.icon as any} size={14} color={data.color} />
          </View>
        </Pressable>
      </ReAnimated.View>
    );
  }

  if (size === 'lg') {
    return (
      <ReAnimated.View
        entering={FadeInUp.delay(delay).duration(500).springify()}
        style={animStyle}
      >
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut}>
          <View style={[styles.lgCard, { borderColor: data.color + '25' }]}>
            <LinearGradient
              colors={[data.color + '12', 'transparent']}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.lgIconWrap, { backgroundColor: data.color + '20' }]}>
              <Ionicons name={data.icon as any} size={22} color={data.color} />
            </View>
            <View style={styles.lgContent}>
              <Text style={[styles.lgLabel, { color: data.color }]}>{data.label}</Text>
              <Text style={styles.lgDesc}>{data.description}</Text>
            </View>
          </View>
        </Pressable>
      </ReAnimated.View>
    );
  }

  // Default: md
  return (
    <ReAnimated.View
      entering={FadeInUp.delay(delay).duration(400).springify()}
      style={animStyle}
    >
      <Pressable onPressIn={onPressIn} onPressOut={onPressOut}>
        <View style={[styles.mdBadge, { borderColor: data.color + '25' }]}>
          <LinearGradient
            colors={[data.color + '15', 'transparent']}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
          <Ionicons name={data.icon as any} size={16} color={data.color} />
          {showLabel && (
            <Text style={[styles.mdLabel, { color: data.color }]}>{data.label}</Text>
          )}
        </View>
      </Pressable>
    </ReAnimated.View>
  );
}

// ─── Badge Row (compact, overlapping) ───
export function KarmaBadgeRow({
  badges,
  size = 'sm',
  maxShow = 4,
}: {
  badges: string[];
  size?: 'sm' | 'md';
  maxShow?: number;
}) {
  const visible = badges.slice(0, maxShow);
  const extra = badges.length - maxShow;

  return (
    <View style={styles.row}>
      {visible.map((b, i) => (
        <KarmaBadge
          key={b}
          badge={b}
          size={size}
          showLabel={size === 'md'}
          delay={i * 80}
        />
      ))}
      {extra > 0 && (
        <ReAnimated.View entering={FadeInUp.delay(maxShow * 80).duration(400)}>
          <View style={styles.extraPill}>
            <Text style={styles.extraText}>+{extra}</Text>
          </View>
        </ReAnimated.View>
      )}
    </View>
  );
}

// ─── Badge Grid (for profile screens) ───
export function KarmaBadgeGrid({
  badges,
  allBadges,
}: {
  badges: string[];
  allBadges?: string[];
}) {
  const all = allBadges || Object.keys(BADGES);

  return (
    <View style={styles.grid}>
      {all.map((b, i) => {
        const earned = badges.includes(b);
        const data = BADGES[b];
        if (!data) return null;

        return (
          <ReAnimated.View
            key={b}
            entering={FadeInUp.delay(i * 60).duration(500).springify()}
            style={[styles.gridItem, !earned && styles.gridItemLocked]}
          >
            <View style={[styles.gridCard, { borderColor: earned ? data.color + '25' : 'rgba(255,255,255,0.06)' }]}>
              {earned && (
                <LinearGradient
                  colors={[data.color + '10', 'transparent']}
                  style={StyleSheet.absoluteFill}
                />
              )}
              <View
                style={[
                  styles.gridIcon,
                  { backgroundColor: earned ? data.color + '20' : 'rgba(255,255,255,0.05)' },
                ]}
              >
                <Ionicons
                  name={data.icon as any}
                  size={24}
                  color={earned ? data.color : 'rgba(255,255,255,0.2)'}
                />
                {!earned && (
                  <View style={styles.lockOverlay}>
                    <Ionicons name="lock-closed" size={12} color="rgba(255,255,255,0.4)" />
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.gridLabel,
                  { color: earned ? '#FFF' : 'rgba(255,255,255,0.25)' },
                ]}
                numberOfLines={1}
              >
                {data.label}
              </Text>
              <Text
                style={[
                  styles.gridDesc,
                  { color: earned ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.15)' },
                ]}
                numberOfLines={2}
              >
                {data.description}
              </Text>
            </View>
          </ReAnimated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // SM
  smBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  // MD
  mdBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mdLabel: {
    fontSize: 11,
    fontFamily: Font.bold,
    letterSpacing: 0.2,
  },
  // LG
  lgCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  lgIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lgContent: {
    flex: 1,
    gap: 2,
  },
  lgLabel: {
    fontSize: 14,
    fontFamily: Font.bold,
  },
  lgDesc: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.45)',
    lineHeight: 16,
  },
  // Row
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  extraPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  extraText: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.5)',
  },
  // Grid
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridItem: {
    width: '30.5%',
  },
  gridItemLocked: {
    opacity: 0.5,
  },
  gridCard: {
    alignItems: 'center',
    padding: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    overflow: 'hidden',
    gap: 6,
    minHeight: 120,
  },
  gridIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 16,
  },
  gridLabel: {
    fontSize: 11,
    fontFamily: Font.bold,
    textAlign: 'center',
  },
  gridDesc: {
    fontSize: 9,
    fontFamily: Font.regular,
    textAlign: 'center',
    lineHeight: 12,
  },
});

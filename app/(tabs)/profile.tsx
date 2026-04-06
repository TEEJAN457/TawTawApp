import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Platform,
  Alert,
} from 'react-native';
import { showToast } from '../../components/ui/Toast';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { MotiView } from 'moti';
import { CURRENT_USER } from '../../constants/mockData';
import { Brand, Shadows, Font, BorderRadius, Spacing, Typography, Springs } from '../../constants/theme';
import BrandAvatar from '../../components/ui/BrandAvatar';
import ProfileStrengthRing from '../../components/ui/ProfileStrengthRing';
import { FlameDisplay } from '../../components/ui/FlameRating';
import { ReviewService } from '../../services/reviews';
import { getVibeTagById } from '../../constants/reviews';
import { KarmaChart } from '../../components/ui/KarmaChart';
import { AuthService } from '../../services/auth';
import { useProfile } from '../../hooks/useSupabase';
import { Storage } from '../../utils/storage';
import { SeedService } from '../../services/seed';
import GlassNavbar, { GLASS_NAVBAR_HEIGHT } from '../../components/ui/GlassNavbar';
import AnimatedCounter from '../../components/ui/AnimatedCounter';

const STATUS_H = Platform.OS === 'ios' ? 54 : 38;
const HEADER_MAX = 260;
const HEADER_MIN = 90;
const SCROLL_DISTANCE = HEADER_MAX - HEADER_MIN;

// ── Gradient divider between sections ──
function GradientDivider() {
  return (
    <LinearGradient
      colors={['transparent', 'rgba(255,255,255,0.06)', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={s.gradientDivider}
      pointerEvents="none"
    />
  );
}

// ── Glass surface card ──
function GlassCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={[s.glassCard, style]}>
      {/* Inner glow top highlight */}
      <LinearGradient
        colors={['rgba(255,255,255,0.08)', 'transparent']}
        style={[StyleSheet.absoluteFill, { borderRadius: BorderRadius.card }]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [topTags, setTopTags] = useState<{ tag: string; count: number }[]>([]);
  const [flameAvg, setFlameAvg] = useState(0);
  const { profile } = useProfile();

  // Use Supabase profile if available, fallback to mock
  const user = profile
    ? {
        ...CURRENT_USER,
        name: profile.name,
        bio: profile.bio || CURRENT_USER.bio,
        photo: profile.avatar_url,
        score: Number(profile.score) || CURRENT_USER.score,
        meetups: profile.meetups_count,
        storiesPosted: profile.stories_count,
        location: profile.location || CURRENT_USER.location,
        plan: profile.plan,
        interests: profile.interests,
      }
    : CURRENT_USER;
  const displayName = user.name === 'You' ? 'User' : user.name;

  // Fetch flame review data
  React.useEffect(() => {
    if (!profile?.id) return;
    ReviewService.getTopTags(profile.id, 2).then(setTopTags).catch(() => {});
    ReviewService.getAverageFlame(profile.id)
      .then((r) => setFlameAvg(r.average))
      .catch(() => {});
  }, [profile?.id]);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // Parallax background moves at 0.5x scroll speed
  const parallaxStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [0, SCROLL_DISTANCE],
          [0, SCROLL_DISTANCE * 0.5],
          Extrapolation.CLAMP
        ),
      },
    ],
  }));

  // Header area compresses from HEADER_MAX to HEADER_MIN
  const headerAreaStyle = useAnimatedStyle(() => ({
    height: interpolate(
      scrollY.value,
      [0, SCROLL_DISTANCE],
      [HEADER_MAX, HEADER_MIN],
      Extrapolation.CLAMP
    ),
    overflow: 'hidden' as const,
  }));

  // Avatar scales down and translates up
  const avatarAnimStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollY.value,
      [0, SCROLL_DISTANCE],
      [1, 0.6],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      scrollY.value,
      [0, SCROLL_DISTANCE],
      [0, -20],
      Extrapolation.CLAMP
    );
    return { transform: [{ scale }, { translateY }] };
  });

  // Name + bio fade out and move up
  const nameAnimStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, SCROLL_DISTANCE * 0.6],
      [1, 0],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      scrollY.value,
      [0, SCROLL_DISTANCE],
      [0, -15],
      Extrapolation.CLAMP
    );
    return { opacity, transform: [{ translateY }] };
  });

  // Sticky mini-header fades in
  const miniHeaderOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [SCROLL_DISTANCE * 0.7, SCROLL_DISTANCE],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));

  // Profile title fades out as user scrolls
  const titleFadeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [0, SCROLL_DISTANCE * 0.5],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  return (
    <View style={s.root}>
      {/* ── Branded background image with parallax ── */}
      <Animated.View style={[StyleSheet.absoluteFillObject, parallaxStyle]}>
        <Image
          source={require('@/assets/images/bg-branded.jpeg')}
          style={[StyleSheet.absoluteFillObject, { height: '120%' }]}
          contentFit="cover"
          pointerEvents="none"
        />
        <LinearGradient
          colors={[
            'rgba(42,21,32,0.88)',
            'rgba(42,21,32,0.82)',
            'rgba(42,21,32,0.95)',
          ]}
          locations={[0, 0.45, 1]}
          style={[StyleSheet.absoluteFillObject, { height: '120%' }]}
          pointerEvents="none"
        />
      </Animated.View>

      {/* ── Glass Navbar (scroll-aware) ── */}
      <GlassNavbar scrollY={scrollY} dark>
        {/* Mini content — fades in when scrolled past hero */}
        <Animated.View style={[s.miniHeaderInner, miniHeaderOpacity]}>
          <BrandAvatar name={displayName} size={30} />
          <Text style={s.miniHeaderName}>{displayName}</Text>
        </Animated.View>

        {/* Always-visible title on left */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
            },
            titleFadeStyle,
          ]}
          pointerEvents="none"
        >
          <Text style={s.navbarTitle}>Profile</Text>
        </Animated.View>

        {/* Settings button always visible */}
        <View style={{ flex: 1 }} />
        <TouchableOpacity
          style={s.settingsBtn}
          activeOpacity={0.6}
          onPress={() => showToast('Settings coming soon', 'done')}
        >
          <Ionicons
            name="settings-outline"
            size={20}
            color="rgba(255,255,255,0.7)"
          />
        </TouchableOpacity>
      </GlassNavbar>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        {/* Spacer for navbar */}
        <View style={{ height: GLASS_NAVBAR_HEIGHT + 8 }} />

        {/* ── Hero Section — collapsing ── */}
        <Animated.View style={[s.heroSection, headerAreaStyle]}>
          {/* Avatar with profile strength ring */}
          <Animated.View style={[s.avatarWrap, avatarAnimStyle]}>
            {/* Glass halo behind ring */}
            <View style={s.avatarGlassHalo} />
            <ProfileStrengthRing
              fields={{
                name: !!user.name && user.name !== 'User',
                bio: !!user.bio,
                avatar: !!profile?.avatar_url,
                location: !!user.location,
                interests: (user.interests?.length || 0) > 0,
                hasStory: (user.storiesPosted || 0) > 0,
                hasReview: flameAvg > 0,
              }}
              size={96}
            >
              <BrandAvatar name={displayName} size={82} />
            </ProfileStrengthRing>
            {/* Online dot */}
            <View style={s.onlineDot} />
          </Animated.View>

          {/* Name, bio, location + vibe tags */}
          <Animated.View style={[s.heroTextBlock, nameAnimStyle]}>
            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 80 }}
            >
              <Text style={s.profileName}>{displayName}</Text>
            </MotiView>

            <MotiView
              from={{ opacity: 0, translateY: 10 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 140 }}
            >
              <Text style={s.profileBio}>{user.bio || 'No bio yet'}</Text>
            </MotiView>

            <MotiView
              from={{ opacity: 0, translateY: 8 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 200 }}
            >
              {/* Location pill */}
              <View style={s.locationPill}>
                <Ionicons
                  name="location"
                  size={12}
                  color="rgba(255,255,255,0.5)"
                />
                <Text style={s.locationText}>{user.location}</Text>
              </View>
            </MotiView>

            {/* Flame + vibe badges */}
            {(flameAvg > 0 || topTags.length > 0) && (
              <MotiView
                from={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', ...Springs.bouncy, delay: 260 }}
                style={s.flameBadgeRow}
              >
                {flameAvg > 0 && <FlameDisplay rating={flameAvg} size="sm" />}
                {topTags.slice(0, 2).map(({ tag }) => {
                  const tagDef = getVibeTagById(tag);
                  if (!tagDef) return null;
                  return (
                    <View key={tag} style={s.vibeTagBadge}>
                      <Ionicons
                        name={tagDef.icon as any}
                        size={10}
                        color="rgba(255,255,255,0.6)"
                      />
                      <Text style={s.vibeTagText}>{tagDef.label}</Text>
                    </View>
                  );
                })}
              </MotiView>
            )}
          </Animated.View>
        </Animated.View>

        {/* ── Karma Score Banner ── */}
        <MotiView
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', ...Springs.gentle, delay: 100 }}
          style={{ marginHorizontal: Spacing.screen, marginBottom: 16 }}
        >
          <GlassCard>
            <LinearGradient
              colors={['rgba(244,201,93,0.12)', 'rgba(244,201,93,0.04)']}
              style={[StyleSheet.absoluteFill, { borderRadius: BorderRadius.card }]}
              pointerEvents="none"
            />
            <View style={s.scoreCardInner}>
              <View style={s.scoreStarCircle}>
                <Ionicons name="star" size={26} color={Brand.accent} />
              </View>
              <View>
                <AnimatedCounter
                  value={user.score}
                  style={s.scoreValue}
                />
                <Text style={s.scoreLabel}>KARMA SCORE</Text>
              </View>
              <View style={s.scoreRightBadge}>
                <Text style={s.scoreRightBadgeText}>TOP 10%</Text>
              </View>
            </View>
          </GlassCard>
        </MotiView>

        {/* ── Stats Row ── */}
        <View style={s.statsRow}>
          {[
            {
              icon: 'star-outline' as const,
              value: user.score,
              label: 'Karma',
              bg: 'rgba(140,47,70,0.25)',
              color: Brand.primaryLight,
              delay: 120,
            },
            {
              icon: 'people-outline' as const,
              value: user.meetups,
              label: 'Meetups',
              bg: 'rgba(200,148,42,0.25)',
              color: Brand.accentLight,
              delay: 180,
            },
            {
              icon: 'book-outline' as const,
              value: user.storiesPosted,
              label: 'Stories',
              bg: 'rgba(61,153,112,0.25)',
              color: Brand.success,
              delay: 240,
            },
          ].map((stat, idx) => (
            <MotiView
              key={stat.label}
              from={{ opacity: 0, translateY: 20, scale: 0.92 }}
              animate={{ opacity: 1, translateY: 0, scale: 1 }}
              transition={{
                type: 'spring',
                ...Springs.gentle,
                delay: stat.delay,
              }}
              style={s.statCardOuter}
            >
              <GlassCard style={s.statCard}>
                <View style={[s.statIconWrap, { backgroundColor: stat.bg }]}>
                  <Ionicons name={stat.icon} size={18} color={stat.color} />
                </View>
                <AnimatedCounter
                  value={stat.value || 0}
                  style={s.statValue}
                />
                <Text style={s.statLabel}>{stat.label}</Text>
              </GlassCard>
            </MotiView>
          ))}
        </View>

        <GradientDivider />

        {/* ── Karma Chart ── */}
        <MotiView
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', ...Springs.gentle, delay: 160 }}
        >
          <KarmaChart currentScore={user.score} />
        </MotiView>

        <View style={{ height: 20 }} />
        <GradientDivider />

        {/* ── Section label: Activity ── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionOverline}>Activity</Text>
        </View>

        {/* ── Activity Menu ── */}
        <MotiView
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', ...Springs.gentle, delay: 100 }}
          style={{ marginHorizontal: Spacing.screen, marginBottom: 20 }}
        >
          <GlassCard>
            {[
              {
                icon: 'book-outline' as const,
                label: 'My Stories',
                onPress: () => showToast('My Stories coming soon', 'done'),
                iconBg: 'rgba(228,87,78,0.15)',
                iconColor: Brand.primaryLight,
              },
              {
                icon: 'bookmark-outline' as const,
                label: 'Saved Stories',
                onPress: () => showToast('Saved Stories coming soon', 'done'),
                iconBg: 'rgba(244,201,93,0.15)',
                iconColor: Brand.accent,
              },
              {
                icon: 'time-outline' as const,
                label: 'Past Interactions',
                onPress: () =>
                  showToast('Past Interactions coming soon', 'done'),
                iconBg: 'rgba(107,203,119,0.15)',
                iconColor: Brand.success,
              },
            ].map((item, idx, arr) => (
              <MotiView
                key={item.label}
                from={{ opacity: 0, translateX: -12 }}
                animate={{ opacity: 1, translateX: 0 }}
                transition={{
                  type: 'spring',
                  ...Springs.gentle,
                  delay: 120 + idx * 60,
                }}
              >
                <TouchableOpacity
                  style={s.menuRow}
                  activeOpacity={0.6}
                  onPress={item.onPress}
                >
                  <View
                    style={[s.menuIcon, { backgroundColor: item.iconBg }]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={item.iconColor}
                    />
                  </View>
                  <Text style={s.menuLabel}>{item.label}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color="rgba(255,255,255,0.2)"
                  />
                </TouchableOpacity>
                {idx < arr.length - 1 && <View style={s.menuDivider} />}
              </MotiView>
            ))}
          </GlassCard>
        </MotiView>

        <GradientDivider />

        {/* ── Section label: Settings ── */}
        <View style={s.sectionHeader}>
          <Text style={s.sectionOverline}>Settings</Text>
        </View>

        {/* ── Settings Menu ── */}
        <MotiView
          from={{ opacity: 0, translateY: 16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', ...Springs.gentle, delay: 120 }}
          style={{ marginHorizontal: Spacing.screen, marginBottom: 20 }}
        >
          <GlassCard>
            {/* Edit Profile */}
            <MotiView
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 140 }}
            >
              <TouchableOpacity
                style={s.menuRow}
                activeOpacity={0.6}
                onPress={() => router.push('/profile')}
              >
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(228,87,78,0.15)' },
                  ]}
                >
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={Brand.primaryLight}
                  />
                </View>
                <Text style={s.menuLabel}>Edit Profile</Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="rgba(255,255,255,0.2)"
                />
              </TouchableOpacity>
            </MotiView>

            <View style={s.menuDivider} />

            {/* Notifications toggle */}
            <MotiView
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 200 }}
            >
              <View style={s.menuRow}>
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(77,150,255,0.15)' },
                  ]}
                >
                  <Ionicons
                    name="notifications-outline"
                    size={18}
                    color="#4D96FF"
                  />
                </View>
                <Text style={s.menuLabel}>Notifications</Text>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={(val) => {
                    setNotificationsEnabled(val);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  trackColor={{
                    false: 'rgba(255,255,255,0.1)',
                    true: Brand.primary,
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </MotiView>

            <View style={s.menuDivider} />

            {/* Premium */}
            <MotiView
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 260 }}
            >
              <TouchableOpacity
                style={s.menuRow}
                activeOpacity={0.6}
                onPress={() => showToast('Premium coming soon', 'done')}
              >
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(200,148,42,0.2)' },
                  ]}
                >
                  <Ionicons
                    name="diamond-outline"
                    size={18}
                    color={Brand.accent}
                  />
                </View>
                <Text style={s.menuLabel}>Premium</Text>
                <View style={s.upgradeBadge}>
                  <Text style={s.upgradeBadgeText}>UPGRADE</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="rgba(255,255,255,0.2)"
                />
              </TouchableOpacity>
            </MotiView>

            <View style={s.menuDivider} />

            {/* Privacy & Safety */}
            <MotiView
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 320 }}
            >
              <TouchableOpacity
                style={s.menuRow}
                activeOpacity={0.6}
                onPress={() => showToast('Privacy & Safety coming soon', 'done')}
              >
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(107,203,119,0.15)' },
                  ]}
                >
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color={Brand.success}
                  />
                </View>
                <Text style={s.menuLabel}>Privacy & Safety</Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="rgba(255,255,255,0.2)"
                />
              </TouchableOpacity>
            </MotiView>

            <View style={s.menuDivider} />

            {/* Help & Support */}
            <MotiView
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'spring', ...Springs.gentle, delay: 380 }}
            >
              <TouchableOpacity
                style={s.menuRow}
                activeOpacity={0.6}
                onPress={() => showToast('Help & Support coming soon', 'done')}
              >
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(155,93,229,0.15)' },
                  ]}
                >
                  <Ionicons
                    name="help-circle-outline"
                    size={18}
                    color="#9B5DE5"
                  />
                </View>
                <Text style={s.menuLabel}>Help & Support</Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color="rgba(255,255,255,0.2)"
                />
              </TouchableOpacity>
            </MotiView>
          </GlassCard>
        </MotiView>

        <GradientDivider />

        {/* ── Dev Tools — remove before production ── */}
        {__DEV__ && (
          <MotiView
            from={{ opacity: 0, translateY: 12 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', ...Springs.gentle, delay: 100 }}
            style={{ marginHorizontal: Spacing.screen, marginBottom: 20, marginTop: 8 }}
          >
            <Text style={s.devOverline}>DEV TOOLS</Text>
            <GlassCard>
              <TouchableOpacity
                style={s.menuRow}
                activeOpacity={0.6}
                onPress={async () => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  Alert.alert(
                    'Seed Database',
                    'Populate with 15 users, 25 stories, 30 requests?',
                    [
                      { text: 'Cancel' },
                      {
                        text: 'Seed',
                        onPress: async () => {
                          try {
                            await SeedService.seedAll();
                            Alert.alert('Done', 'Database seeded!');
                          } catch (e: any) {
                            Alert.alert('Error', e.message);
                          }
                        },
                      },
                    ]
                  );
                }}
              >
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(61,153,112,0.2)' },
                  ]}
                >
                  <Ionicons name="leaf-outline" size={18} color="#3D9970" />
                </View>
                <Text style={s.menuLabel}>Seed Database</Text>
              </TouchableOpacity>

              <View style={s.menuDivider} />

              <TouchableOpacity
                style={s.menuRow}
                activeOpacity={0.6}
                onPress={async () => {
                  Alert.alert('Clear All Data', 'This will delete everything!', [
                    { text: 'Cancel' },
                    {
                      text: 'Clear',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await SeedService.clearAll();
                          Alert.alert('Done', 'All data cleared');
                        } catch (e: any) {
                          Alert.alert('Error', e.message);
                        }
                      },
                    },
                  ]);
                }}
              >
                <View
                  style={[
                    s.menuIcon,
                    { backgroundColor: 'rgba(224,96,112,0.2)' },
                  ]}
                >
                  <Ionicons name="trash-outline" size={18} color="#E06070" />
                </View>
                <Text style={s.menuLabel}>Clear All Data</Text>
              </TouchableOpacity>
            </GlassCard>
          </MotiView>
        )}

        {/* ── Logout Button ── */}
        <MotiView
          from={{ opacity: 0, translateY: 12 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', ...Springs.gentle, delay: 140 }}
          style={{ marginHorizontal: Spacing.screen }}
        >
          <TouchableOpacity
            style={s.logoutBtn}
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              try {
                await AuthService.signOut();
                Storage.delete('onboarding_complete');
                router.replace('/');
              } catch {
                showToast('Logout failed', 'error');
              }
            }}
            activeOpacity={0.6}
          >
            {/* Error tint gradient */}
            <LinearGradient
              colors={['rgba(224,96,112,0.18)', 'rgba(224,96,112,0.08)']}
              style={[StyleSheet.absoluteFill, { borderRadius: BorderRadius.button }]}
              pointerEvents="none"
            />
            <Ionicons name="log-out-outline" size={20} color="#E06070" />
            <Text style={s.logoutText}>Log Out</Text>
          </TouchableOpacity>
        </MotiView>

        <Text style={s.versionText}>TawTaw v1.0.0</Text>
      </Animated.ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#2A1520',
  },
  scroll: {
    paddingBottom: 120,
  },

  // ── Navbar ──
  navbarTitle: {
    fontSize: 20,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  settingsBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  miniHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  miniHeaderName: {
    fontSize: 16,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },

  // ── Hero ──
  heroSection: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGlassHalo: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Brand.success,
    borderWidth: 3,
    borderColor: '#2A1520',
  },
  heroTextBlock: {
    alignItems: 'center',
  },
  profileName: {
    fontSize: 26,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    marginBottom: 6,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  profileBio: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    marginBottom: 10,
    paddingHorizontal: 24,
    lineHeight: 20,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignSelf: 'center',
  },
  locationText: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.45)',
  },
  flameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  vibeTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  vibeTagText: {
    fontSize: 10,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.6)',
  },

  // ── Glass Card ──
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.055)',
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
    ...Shadows.md,
  },

  // ── Score Banner ──
  scoreCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
  },
  scoreStarCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(244,201,93,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    fontSize: 30,
    fontFamily: Font.extrabold,
    color: '#FFFFFF',
    lineHeight: 34,
  },
  scoreLabel: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.35)',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 1,
  },
  scoreRightBadge: {
    marginLeft: 'auto',
    backgroundColor: 'rgba(244,201,93,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(244,201,93,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  scoreRightBadgeText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: Brand.accent,
    letterSpacing: 0.8,
  },

  // ── Stats ──
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screen,
    gap: 12,
    marginBottom: 20,
  },
  statCardOuter: {
    flex: 1,
  },
  statCard: {
    paddingVertical: 18,
    alignItems: 'center',
    gap: 0,
  },
  statIconWrap: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 22,
    fontFamily: Font.extrabold,
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 3,
  },

  // ── Section header ──
  sectionHeader: {
    paddingHorizontal: Spacing.screen,
    paddingTop: 20,
    paddingBottom: 10,
  },
  sectionOverline: {
    ...Typography.overline,
    color: 'rgba(255,255,255,0.3)',
  },
  devOverline: {
    ...Typography.overline,
    color: 'rgba(255,80,80,0.5)',
    marginBottom: 8,
    paddingHorizontal: 2,
  },

  // ── Menu Rows ──
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.sm,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 15,
    fontFamily: Font.medium,
    color: '#FFFFFF',
    flex: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginLeft: 68,
    marginRight: 0,
  },
  upgradeBadge: {
    backgroundColor: Brand.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
    marginRight: 6,
  },
  upgradeBadgeText: {
    fontSize: 9,
    fontFamily: Font.bold,
    color: '#2A1520',
    letterSpacing: 0.8,
  },

  // ── Gradient divider ──
  gradientDivider: {
    height: 1,
    marginHorizontal: Spacing.screen,
    marginBottom: 4,
  },

  // ── Logout ──
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: BorderRadius.button,
    borderWidth: 1,
    borderColor: 'rgba(224,96,112,0.22)',
    overflow: 'hidden',
  },
  logoutText: {
    fontSize: 15,
    fontFamily: Font.bold,
    color: '#E06070',
  },
  versionText: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.2)',
    textAlign: 'center',
    marginTop: 20,
  },
});

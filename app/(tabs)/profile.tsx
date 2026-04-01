import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Platform,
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
} from 'react-native-reanimated';
import { CURRENT_USER } from '../../constants/mockData';
import { Brand, Shadows, Font, BorderRadius, Spacing } from '../../constants/theme';
import BrandAvatar from '../../components/ui/BrandAvatar';
import ProfileStrengthRing from '../../components/ui/ProfileStrengthRing';
import { FlameDisplay } from '../../components/ui/FlameRating';
import { ReviewService } from '../../services/reviews';
import { getVibeTagById } from '../../constants/reviews';
import { Ionicons as IoniconsType } from '@expo/vector-icons';
import { KarmaChart } from '../../components/ui/KarmaChart';
import { AuthService } from '../../services/auth';
import { useProfile } from '../../hooks/useSupabase';
import { Storage } from '../../utils/storage';
import { SeedService } from '../../services/seed';
import { Alert } from 'react-native';

const STATUS_H = Platform.OS === 'ios' ? 54 : 38;
const HEADER_MAX = 220;
const HEADER_MIN = 90;
const SCROLL_DISTANCE = HEADER_MAX - HEADER_MIN;

export default function ProfileScreen() {
  const router = useRouter();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [topTags, setTopTags] = useState<{ tag: string; count: number }[]>([]);
  const [flameAvg, setFlameAvg] = useState(0);
  const { profile } = useProfile();

  // Use Supabase profile if available, fallback to mock
  const user = profile ? {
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
  } : CURRENT_USER;
  const displayName = user.name === 'You' ? 'User' : user.name;

  // Fetch flame review data
  React.useEffect(() => {
    if (!profile?.id) return;
    ReviewService.getTopTags(profile.id, 2).then(setTopTags).catch(() => {});
    ReviewService.getAverageFlame(profile.id).then(r => setFlameAvg(r.average)).catch(() => {});
  }, [profile?.id]);

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  // Parallax background: moves at 0.5x scroll speed
  const parallaxStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, SCROLL_DISTANCE], [0, SCROLL_DISTANCE * 0.5], Extrapolation.CLAMP) },
    ],
  }));

  // Header area compresses from HEADER_MAX to HEADER_MIN
  const headerAreaStyle = useAnimatedStyle(() => ({
    height: interpolate(scrollY.value, [0, SCROLL_DISTANCE], [HEADER_MAX, HEADER_MIN], Extrapolation.CLAMP),
    overflow: 'hidden' as const,
  }));

  // Avatar scales down and translates up
  const avatarAnimStyle = useAnimatedStyle(() => {
    const scale = interpolate(scrollY.value, [0, SCROLL_DISTANCE], [1, 0.6], Extrapolation.CLAMP);
    const translateY = interpolate(scrollY.value, [0, SCROLL_DISTANCE], [0, -20], Extrapolation.CLAMP);
    return { transform: [{ scale }, { translateY }] };
  });

  // Name + bio fade out and move up
  const nameAnimStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollY.value, [0, SCROLL_DISTANCE * 0.6], [1, 0], Extrapolation.CLAMP);
    const translateY = interpolate(scrollY.value, [0, SCROLL_DISTANCE], [0, -15], Extrapolation.CLAMP);
    return { opacity, transform: [{ translateY }] };
  });

  // Sticky mini-header fades in
  const miniHeaderStyle = useAnimatedStyle(() => {
    const opacity = interpolate(scrollY.value, [SCROLL_DISTANCE * 0.7, SCROLL_DISTANCE], [0, 1], Extrapolation.CLAMP);
    return { opacity, pointerEvents: opacity > 0.1 ? 'auto' as const : 'none' as const };
  });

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
          colors={['rgba(255,248,244,0.55)', 'rgba(247,239,234,0.5)', 'rgba(255,248,244,0.6)']}
          locations={[0, 0.5, 1]}
          style={[StyleSheet.absoluteFillObject, { height: '120%' }]}
          pointerEvents="none"
        />
      </Animated.View>

      {/* ── Sticky mini-header ── */}
      <Animated.View style={[s.miniHeader, miniHeaderStyle]}>
        <View style={s.miniHeaderInner}>
          <BrandAvatar name={displayName} size={32} />
          <Text style={s.miniHeaderName}>{displayName}</Text>
        </View>
        <TouchableOpacity style={s.settingsBtn} activeOpacity={0.6} onPress={() => showToast('Settings coming soon', 'done')}>
          <Ionicons name="settings-outline" size={22} color="rgba(46,42,42,0.6)" />
        </TouchableOpacity>
      </Animated.View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
      >
        {/* Clean warm header */}
        <View style={s.header}>
          <Text style={s.headerTitle}>Profile</Text>
          <TouchableOpacity style={s.settingsBtn} activeOpacity={0.6} onPress={() => showToast('Settings coming soon', 'done')}>
            <Ionicons name="settings-outline" size={22} color="rgba(46,42,42,0.6)" />
          </TouchableOpacity>
        </View>

        {/* Profile card - collapsing area */}
        <Animated.View style={[s.profileCard, headerAreaStyle]}>
          <Animated.View style={[s.avatarWrap, avatarAnimStyle]}>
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
            <View style={s.onlineDot} />
          </Animated.View>
          <Animated.View style={[{ alignItems: 'center' }, nameAnimStyle]}>
            <Text style={s.profileName}>{displayName}</Text>
            <Text style={s.profileBio}>{user.bio || 'No bio yet'}</Text>
            <View style={s.locationRow}>
              <Ionicons name="location" size={14} color="rgba(46,42,42,0.3)" />
              <Text style={s.locationText}>{user.location}</Text>
            </View>

            {/* Flame + vibe badges */}
            {(flameAvg > 0 || topTags.length > 0) && (
              <View style={s.flameBadgeRow}>
                {flameAvg > 0 && <FlameDisplay rating={flameAvg} size="sm" />}
                {topTags.slice(0, 2).map(({ tag }) => {
                  const tagDef = getVibeTagById(tag);
                  if (!tagDef) return null;
                  return (
                    <View key={tag} style={s.vibeTagBadge}>
                      <Ionicons name={tagDef.icon as any} size={10} color="rgba(46,42,42,0.7)" />
                      <Text style={s.vibeTagText}>{tagDef.label}</Text>
                    </View>
                  );
                })}
              </View>
            )}
          </Animated.View>
        </Animated.View>

        {/* Score Banner */}
        <View style={s.scoreCard}>
          <View style={s.scoreStarCircle}>
            <Ionicons name="star" size={26} color={Brand.accent} />
          </View>
          <View>
            <Text style={s.scoreValue}>{user.score}</Text>
            <Text style={s.scoreLabel}>KARMA</Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={s.statsRow}>
          <View style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: 'rgba(140,47,70,0.2)' }]}>
              <Ionicons name="star-outline" size={20} color={Brand.primaryLight} />
            </View>
            <Text style={s.statValue}>{user.score}</Text>
            <Text style={s.statLabel}>Karma</Text>
          </View>
          <View style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: 'rgba(200,148,42,0.2)' }]}>
              <Ionicons name="people-outline" size={20} color={Brand.accentLight} />
            </View>
            <Text style={s.statValue}>{user.meetups}</Text>
            <Text style={s.statLabel}>Meetups</Text>
          </View>
          <View style={s.statCard}>
            <View style={[s.statIcon, { backgroundColor: 'rgba(61,153,112,0.2)' }]}>
              <Ionicons name="book-outline" size={20} color={Brand.success} />
            </View>
            <Text style={s.statValue}>{user.storiesPosted}</Text>
            <Text style={s.statLabel}>Stories</Text>
          </View>
        </View>

        {/* Karma Score Chart */}
        <KarmaChart currentScore={user.score} />
        <View style={{ height: 16 }} />

        {/* Activity Section */}
        <View style={s.sectionCard}>
          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => showToast('My Stories coming soon', 'done')}>
            <View style={s.menuIcon}>
              <Ionicons name="book-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>My Stories</Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
          <View style={s.menuDivider} />
          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => showToast('Saved Stories coming soon', 'done')}>
            <View style={s.menuIcon}>
              <Ionicons name="bookmark-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>Saved Stories</Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
          <View style={s.menuDivider} />
          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => showToast('Past Interactions coming soon', 'done')}>
            <View style={s.menuIcon}>
              <Ionicons name="time-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>Past Interactions</Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
        </View>

        {/* Settings Section */}
        <View style={s.sectionCard}>
          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => router.push('/profile')}>
            <View style={s.menuIcon}>
              <Ionicons name="person-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>Edit Profile</Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
          <View style={s.menuDivider} />

          <View style={s.menuRow}>
            <View style={s.menuIcon}>
              <Ionicons name="notifications-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>Notifications</Text>
            <Switch
              value={notificationsEnabled}
              onValueChange={(val) => {
                setNotificationsEnabled(val);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }}
              trackColor={{ false: 'rgba(46,42,42,0.1)', true: Brand.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
          <View style={s.menuDivider} />

          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => showToast('Premium coming soon', 'done')}>
            <View style={[s.menuIcon, { backgroundColor: 'rgba(200,148,42,0.2)' }]}>
              <Ionicons name="diamond-outline" size={18} color={Brand.accent} />
            </View>
            <Text style={s.menuLabel}>Premium</Text>
            <View style={s.upgradeBadge}>
              <Text style={s.upgradeBadgeText}>UPGRADE</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
          <View style={s.menuDivider} />

          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => showToast('Privacy & Safety coming soon', 'done')}>
            <View style={s.menuIcon}>
              <Ionicons name="shield-checkmark-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>Privacy & Safety</Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
          <View style={s.menuDivider} />

          <TouchableOpacity style={s.menuRow} activeOpacity={0.6} onPress={() => showToast('Help & Support coming soon', 'done')}>
            <View style={s.menuIcon}>
              <Ionicons name="help-circle-outline" size={18} color="rgba(46,42,42,0.5)" />
            </View>
            <Text style={s.menuLabel}>Help & Support</Text>
            <Ionicons name="chevron-forward" size={18} color="rgba(46,42,42,0.25)" />
          </TouchableOpacity>
        </View>

        {/* Dev Tools — remove before production */}
        {__DEV__ && (
          <View style={[s.sectionCard, { marginTop: 12 }]}>
            <Text style={[s.menuLabel, { opacity: 0.5, marginBottom: 8, paddingHorizontal: 16 }]}>DEV TOOLS</Text>
            <TouchableOpacity
              style={s.menuRow}
              activeOpacity={0.6}
              onPress={async () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                Alert.alert('Seed Database', 'Populate with 15 users, 25 stories, 30 requests?', [
                  { text: 'Cancel' },
                  { text: 'Seed', onPress: async () => {
                    try {
                      await SeedService.seedAll();
                      Alert.alert('Done', 'Database seeded!');
                    } catch (e: any) {
                      Alert.alert('Error', e.message);
                    }
                  }},
                ]);
              }}
            >
              <View style={s.menuIcon}>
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
                  { text: 'Clear', style: 'destructive', onPress: async () => {
                    try {
                      await SeedService.clearAll();
                      Alert.alert('Done', 'All data cleared');
                    } catch (e: any) {
                      Alert.alert('Error', e.message);
                    }
                  }},
                ]);
              }}
            >
              <View style={s.menuIcon}>
                <Ionicons name="trash-outline" size={18} color="#E06070" />
              </View>
              <Text style={s.menuLabel}>Clear All Data</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Logout */}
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
          <Ionicons name="log-out-outline" size={20} color="#E06070" />
          <Text style={s.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={s.versionText}>TawTaw v1.0.0</Text>
      </Animated.ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFF8F4',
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
    backgroundColor: 'rgba(46,42,42,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.1)',
  },
  vibeTagText: {
    fontSize: 10,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.6)',
  },
  scroll: {
    paddingBottom: 120,
  },

  // ── Header: clean, warm ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: STATUS_H,
    paddingBottom: 8,
    paddingHorizontal: Spacing.screen,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
    letterSpacing: -0.5,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Sticky mini-header ──
  miniHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: STATUS_H,
    paddingBottom: 10,
    paddingHorizontal: Spacing.screen,
    backgroundColor: 'rgba(255,248,244,0.85)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(46,42,42,0.05)',
  },
  miniHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  miniHeaderName: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#2E2A2A',
  },

  // ── Profile card ──
  profileCard: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 16,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Brand.success,
    borderWidth: 3,
    borderColor: '#FFF8F4',
  },
  profileName: {
    fontSize: 24,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
    marginBottom: 4,
  },
  profileBio: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.5)',
    textAlign: 'center',
    marginBottom: 6,
    paddingHorizontal: 20,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.35)',
  },

  // ── Score Card ──
  scoreCard: {
    marginHorizontal: Spacing.screen,
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderRadius: BorderRadius.card,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },
  scoreStarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(200,148,42,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: {
    fontSize: 28,
    fontFamily: Font.extrabold,
    color: '#2E2A2A',
    lineHeight: 32,
  },
  scoreLabel: {
    fontSize: 11,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.35)',
    letterSpacing: 1,
  },

  // ── Stats ──
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.screen,
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderRadius: BorderRadius.xl,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontFamily: Font.bold,
    color: '#2E2A2A',
  },
  statLabel: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.35)',
    marginTop: 2,
  },

  // ── Section cards ──
  sectionCard: {
    marginHorizontal: Spacing.screen,
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderRadius: BorderRadius.card,
    marginBottom: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    backgroundColor: 'rgba(46,42,42,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 15,
    fontFamily: Font.medium,
    color: '#2E2A2A',
    flex: 1,
  },
  menuDivider: {
    height: 1,
    backgroundColor: 'rgba(46,42,42,0.04)',
    marginLeft: 70,
  },
  upgradeBadge: {
    backgroundColor: Brand.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 8,
  },
  upgradeBadgeText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  // ── Logout ──
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: Spacing.screen,
    paddingVertical: 16,
    borderRadius: BorderRadius.button,
    backgroundColor: 'rgba(200,60,80,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(200,60,80,0.2)',
    marginTop: 4,
  },
  logoutText: {
    fontSize: 15,
    fontFamily: Font.bold,
    color: '#E06070',
  },
  versionText: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.2)',
    textAlign: 'center',
    marginTop: 16,
  },
});

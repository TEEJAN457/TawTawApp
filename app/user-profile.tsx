import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  Animated,
  FlatList,
  Share,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Brand, Font, Shadows, BorderRadius, Spacing, Springs } from '../constants/theme';
import { showToast } from '../components/ui/Toast';
import { FlameDisplay } from '../components/ui/FlameRating';
import { ReviewService } from '../services/reviews';
import { getVibeTagById } from '../constants/reviews';
import { getUserById, getActivityHistory, MOCK_STORIES } from '../constants/mockData';
import { CATEGORIES } from '../constants/categories';
import { useUserProfile } from '../hooks/useSupabase';
// Skia heavy effects removed for performance

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const STATUS_H = Platform.OS === 'ios' ? 56 : 40;
const STORY_CARD_W = 130;
const STORY_CARD_H = 185;
const AVATAR_SIZE = 100;
const COVER_H = 320;
const GRID_GAP = 4;

const CATEGORY_COLORS: Record<string, string> = {
  hangout: Brand.hangout, ride: Brand.ride, tickets: Brand.tickets,
  event: Brand.event, service: Brand.service, activity: Brand.activity,
};
const CATEGORY_ICONS: Record<string, string> = {
  hangout: 'people', ride: 'car-sport', tickets: 'ticket',
  event: 'sparkles', service: 'briefcase', activity: 'fitness',
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Story Carousel Card — frosted glass
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function StoryCard({ story, index }: { story: any; index: number }) {
  const scale = useRef(new Animated.Value(0.8)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, delay: index * 70, ...Springs.gentle, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: 450, delay: index * 70, useNativeDriver: true }),
    ]).start();
  }, []);

  const color = CATEGORY_COLORS[story.category] || Brand.primary;

  return (
    <Animated.View style={[s.storyCard, { opacity: fade, transform: [{ scale }] }]}>
      <LinearGradient
        colors={[color, color + 'BB']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={s.storyCardGrad}
      >
        {/* Glass highlight top */}
        <View style={s.storyCardShine} pointerEvents="none" />
        <View style={s.storyCardIconWrap}>
          <Ionicons name={CATEGORY_ICONS[story.category] as any || 'layers'} size={18} color="#FFF" />
        </View>
        <View>
          <Text style={s.storyCardTitle} numberOfLines={2}>{story.title}</Text>
          <Text style={s.storyCardMeta}>{story.time}</Text>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Main Screen
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
type TabId = 'stories' | 'activity' | 'reviews';

export default function UserProfileScreen() {
  const router = useRouter();
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const { profile: supaProfile } = useUserProfile(userId || null);
  // Use Supabase profile if available, fallback to mock
  const mockUser = getUserById(userId || '1');
  const user = supaProfile ? {
    ...mockUser,
    name: supaProfile.name,
    bio: supaProfile.bio || mockUser?.bio,
    photo: supaProfile.avatar_url,
    score: Number(supaProfile.score) || mockUser?.score || 0,
    meetups: supaProfile.meetups_count,
    storiesPosted: supaProfile.stories_count,
    location: supaProfile.location || mockUser?.location,
    interests: supaProfile.interests,
    lookingFor: supaProfile.looking_for || mockUser?.lookingFor,
  } : mockUser;
  const activities = getActivityHistory(userId || '1');
  const userStories = MOCK_STORIES.filter(st => st.userId === (userId || '1'));

  const [activeTab, setActiveTab] = useState<TabId>('stories');
  const [topTags, setTopTags] = useState<{ tag: string; count: number }[]>([]);
  const [flameAvg, setFlameAvg] = useState<{ average: number; total: number }>({ average: 0, total: 0 });

  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  const avatarPop = useRef(new Animated.Value(0.6)).current;
  const avatarSlide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(avatarPop, { toValue: 1, damping: 14, stiffness: 120, mass: 0.6, useNativeDriver: true }),
      Animated.spring(avatarSlide, { toValue: 0, ...Springs.gentle, useNativeDriver: true }),
    ]).start();
  }, []);

  // Fetch flame reviews data
  useEffect(() => {
    if (!userId) return;
    ReviewService.getTopTags(userId, 3).then(setTopTags).catch(() => {});
    ReviewService.getAverageFlame(userId).then(setFlameAvg).catch(() => {});
  }, [userId]);

  const completedCount = activities.filter(a => a.status === 'completed').length;
  const avgRating = useMemo(() => {
    const rated = activities.filter(a => a.rating !== null);
    if (!rated.length) return 0;
    return rated.reduce((sum, a) => sum + (a.rating || 0), 0) / rated.length;
  }, [activities]);

  const handleMessage = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: '/chat', params: { userId: user?.id || '1', userName: user?.name || 'User' } });
  }, [user, router]);

  // Parallax
  const coverTranslateY = scrollY.interpolate({ inputRange: [0, 200], outputRange: [0, -50], extrapolate: 'clamp' });
  const coverScale = scrollY.interpolate({ inputRange: [-100, 0], outputRange: [1.15, 1], extrapolate: 'clamp' });

  if (!user) {
    return (
      <View style={[s.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: Brand.textSecondary, fontSize: 16, fontFamily: Font.medium }}>User not found</Text>
      </View>
    );
  }

  const storiesToShow = userStories.length > 0 ? userStories : MOCK_STORIES.slice(0, 4);

  return (
    <Animated.View style={[s.container, { opacity: fadeIn }]}>
      {/* ── Floating top bar ── */}
      <View style={s.topBar}>
        <TouchableOpacity
          style={s.topBarBtn}
          onPress={() => router.canGoBack() ? router.back() : router.push('/(tabs)')}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <Text style={s.topBarTitle}>Profile</Text>
        <TouchableOpacity style={s.topBarBtn} activeOpacity={0.7} onPress={() => Alert.alert('Options', '', [{ text: 'Report', style: 'destructive' }, { text: 'Block', style: 'destructive' }, { text: 'Cancel', style: 'cancel' }])}>
          <Ionicons name="ellipsis-horizontal" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <Animated.ScrollView
        style={s.scrollView}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      >
        {/* ════════════════════════════════════
            1. HERO HEADER — gradient → blur → orbs → content
        ════════════════════════════════════ */}
        <View style={s.heroWrapper}>
          {/* Layer 1: Background gradient */}
          <Animated.View style={[s.heroBg, { transform: [{ translateY: coverTranslateY }, { scale: coverScale }] }]}>
            <LinearGradient
              colors={[Brand.primaryDark, Brand.primaryDark, Brand.primary, Brand.primaryLight]}
              locations={[0, 0.3, 0.6, 1]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.heroGradient}
            />
          </Animated.View>

          {/* Layer 2: Frosted blur overlay */}
          <BlurView intensity={40} tint="dark" style={s.heroBlur} />

          {/* Layer 3: Atmospheric light orbs */}
          <View style={s.heroOrb1} pointerEvents="none" />
          <View style={s.heroOrb2} pointerEvents="none" />
          <View style={s.heroOrb3} pointerEvents="none" />
          <View style={s.heroOrb4} pointerEvents="none" />

          {/* Gradient fade — smooth transition into content (behind cards) */}
          <LinearGradient
            colors={['transparent', Brand.background + '80', Brand.background]}
            locations={[0, 0.5, 1]}
            style={s.heroCurve}
            pointerEvents="none"
          />

          {/* Layer 4: Content — stories carousel (above the fade) */}
          <View style={s.storiesSection}>
            <FlatList
              data={storiesToShow}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={item => item.id}
              contentContainerStyle={{ paddingHorizontal: Spacing.screen }}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              renderItem={({ item, index }) => <StoryCard story={item} index={index} />}
            />
          </View>
        </View>

        {/* ════════════════════════════════════
            4. AVATAR HERO — prominent overlap with glow
        ════════════════════════════════════ */}
        <Animated.View style={[s.avatarSection, { transform: [{ translateY: avatarSlide }, { scale: avatarPop }] }]}>
          {/* Glow behind avatar */}
          <View style={s.avatarGlow} />
          {/* Avatar + verified wrapper */}
          <View style={s.avatarWrap}>
            <LinearGradient colors={Brand.gradient} style={s.avatarRing}>
              <View style={s.avatarInner}>
                <Text style={s.avatarLetter}>{user.name.charAt(0)}</Text>
              </View>
            </LinearGradient>
            {/* Verified badge — positioned relative to avatar */}
            <View style={s.verifiedBadge}>
              <LinearGradient colors={[Brand.accent, Brand.accentLight]} style={s.verifiedInner}>
                <Ionicons name="checkmark" size={12} color="#FFF" />
              </LinearGradient>
            </View>
          </View>
        </Animated.View>

        {/* ════════════════════════════════════
            8. TYPOGRAPHY — strong hierarchy
        ════════════════════════════════════ */}
        <View style={s.profileInfo}>
          <Text style={s.userName}>{user.name}</Text>
          <Text style={s.userHandle}>@{user.name.toLowerCase()}</Text>
          <Text style={s.userBio}>{user.bio}</Text>
          <View style={s.locationRow}>
            <Ionicons name="location" size={13} color={Brand.primary} />
            <Text style={s.locationText}>{user.location}</Text>
          </View>

          {/* Flame rating + top vibe tags */}
          {(flameAvg.average > 0 || topTags.length > 0) && (
            <View style={s.flameBadgeRow}>
              {flameAvg.average > 0 && <FlameDisplay rating={flameAvg.average} size="md" />}
              {topTags.slice(0, 2).map(({ tag }) => {
                const tagDef = getVibeTagById(tag);
                if (!tagDef) return null;
                return (
                  <View key={tag} style={s.vibeTagBadge}>
                    <Ionicons name={tagDef.icon as any} size={12} color={Brand.primary} />
                    <Text style={s.vibeTagText}>{tagDef.label}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* ════════════════════════════════════
            2. STATS — glass card
        ════════════════════════════════════ */}
        <View style={s.statsCard}>
          <View style={s.statsGlass}>
            {[
              { val: user.storiesPosted, label: 'Stories' },
              { val: user.meetups, label: 'Meetups' },
              { val: flameAvg.average > 0 ? flameAvg.average.toFixed(1) : user.score, label: 'Karma' },
            ].map((stat, i) => (
              <React.Fragment key={i}>
                {i > 0 && <View style={s.statDivider} />}
                <View style={s.statItem}>
                  <Text style={s.statNumber}>{stat.val}</Text>
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </View>

        {/* ════════════════════════════════════
            5. BUTTONS — gradient CTA + outlined circles
        ════════════════════════════════════ */}
        <View style={s.actionRow}>
          <TouchableOpacity onPress={handleMessage} activeOpacity={0.85} style={s.msgBtn}>
            <LinearGradient
              colors={Brand.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.msgBtnGrad}
            >
              {/* Inner shine */}
              <View style={s.msgBtnShine} pointerEvents="none" />
              <Ionicons name="chatbubble" size={16} color="#FFF" />
              <Text style={s.msgBtnText}>Message</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={s.circleBtn} activeOpacity={0.7} onPress={() => { if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); showToast('Friend request sent!', 'done'); }}>
            <Ionicons name="person-add-outline" size={18} color={Brand.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={s.circleBtnMuted} activeOpacity={0.7} onPress={() => Share.share({ message: `Check out ${user.name}'s profile on TawTaw!` })}>
            <Ionicons name="share-outline" size={18} color={Brand.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* ════════════════════════════════════
            6. INTERESTS — tinted pill chips
        ════════════════════════════════════ */}
        <View style={s.interestsRow}>
          {user.interests.map((interest, i) => (
            <LinearGradient
              key={i}
              colors={[Brand.primary + '14', Brand.primary + '08']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={s.interestPill}
            >
              <Text style={s.interestText}>{interest}</Text>
            </LinearGradient>
          ))}
        </View>

        {/* ════════════════════════════════════
            FACTS — glass info cards
        ════════════════════════════════════ */}
        <View style={s.factsRow}>
          {[
            { icon: 'chatbubble-outline' as const, val: user.replyTime, label: 'Reply', tint: Brand.accent },
            { icon: 'calendar-outline' as const, val: user.joinedDate, label: 'Joined', tint: Brand.primary },
            { icon: 'shield-checkmark-outline' as const, val: 'High', label: 'Trust', tint: Brand.success },
          ].map((f, i) => (
            <View key={i} style={s.factCard}>
              <View style={[s.factIconCircle, { backgroundColor: f.tint + '12' }]}>
                <Ionicons name={f.icon} size={16} color={f.tint} />
              </View>
              <Text style={s.factValue}>{f.val}</Text>
              <Text style={s.factLabel}>{f.label}</Text>
            </View>
          ))}
        </View>

        {/* ════════════════════════════════════
            TAB BAR — segmented glass
        ════════════════════════════════════ */}
        <View style={s.tabBar}>
          {(['stories', 'activity', 'reviews'] as TabId[]).map(tab => {
            const active = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[s.tab, active && s.tabActive]}
                onPress={() => { setActiveTab(tab); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={tab === 'stories' ? 'grid' : tab === 'activity' ? 'time' : 'chatbubbles-outline'}
                  size={18}
                  color={active ? Brand.primary : Brand.textTertiary}
                />
                <Text style={[s.tabText, active && s.tabTextActive]}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ════════════════════════════════════
            CONTENT
        ════════════════════════════════════ */}
        {activeTab === 'stories' && (
          <View style={s.grid}>
            {(userStories.length > 0 ? userStories : MOCK_STORIES.slice(0, 6)).map((story) => {
              const color = CATEGORY_COLORS[story.category] || Brand.primary;
              return (
                <TouchableOpacity
                  key={story.id}
                  style={s.gridItem}
                  activeOpacity={0.85}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push({ pathname: '/card-detail', params: { storyId: story.id } });
                  }}
                >
                  <LinearGradient colors={[color, color + '88']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.gridItemGrad}>
                    <View style={s.gridCatBadge}>
                      <Ionicons name={CATEGORY_ICONS[story.category] as any || 'layers'} size={10} color="#FFF" />
                    </View>
                    <Text style={s.gridItemTitle} numberOfLines={2}>{story.title}</Text>
                    <Text style={s.gridItemMeta}>{story.time}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {activeTab === 'activity' && (
          <View style={s.listSection}>
            {activities.length > 0 ? activities.map((a) => {
              const color = CATEGORY_COLORS[a.category] || Brand.primary;
              const done = a.status === 'completed';
              return (
                <View key={a.id} style={s.activityCard}>
                  <View style={[s.activityDot, { backgroundColor: done ? Brand.success : color }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.activityTitle} numberOfLines={1}>{a.title}</Text>
                    <View style={s.activityMeta}>
                      <Text style={s.activityDate}>{a.date}</Text>
                      <View style={[s.activityStatus, { backgroundColor: done ? Brand.successLight : color + '15' }]}>
                        <Text style={[s.activityStatusText, { color: done ? Brand.success : color }]}>
                          {done ? 'Completed' : a.status === 'active' ? 'Active' : 'Cancelled'}
                        </Text>
                      </View>
                    </View>
                    {a.matchedUser && <Text style={s.activityMatch}>with {a.matchedUser.name}</Text>}
                  </View>
                  {a.rating !== null && (
                    <View style={s.ratingBadge}>
                      <Ionicons name="star" size={11} color={Brand.accent} />
                      <Text style={s.ratingBadgeText}>{a.rating}</Text>
                    </View>
                  )}
                </View>
              );
            }) : (
              <View style={s.empty}><Ionicons name="layers-outline" size={40} color={Brand.textTertiary} /><Text style={s.emptyText}>No activity yet</Text></View>
            )}
          </View>
        )}

        {activeTab === 'reviews' && (
          <View style={s.listSection}>
            {activities.filter(a => a.review).length > 0 ? activities.filter(a => a.review).map((a) => {
              const color = CATEGORY_COLORS[a.category] || Brand.primary;
              return (
                <View key={a.id} style={s.reviewCard}>
                  <View style={s.reviewHeader}>
                    <View style={[s.reviewAvatar, { backgroundColor: color + '18' }]}>
                      <Text style={[s.reviewAvatarLetter, { color }]}>{a.matchedUser?.name?.charAt(0)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.reviewName}>{a.matchedUser?.name}</Text>
                      <View style={s.reviewStars}>
                        {[1, 2, 3, 4, 5].map(n => (
                          <Ionicons key={n} name={n <= (a.rating || 0) ? 'star' : 'star-outline'} size={11} color={Brand.accent} />
                        ))}
                      </View>
                    </View>
                    <Text style={s.reviewDate}>{a.date}</Text>
                  </View>
                  <Text style={s.reviewText}>"{a.review}"</Text>
                </View>
              );
            }) : (
              <View style={s.empty}><Ionicons name="chatbubbles-outline" size={40} color={Brand.textTertiary} /><Text style={s.emptyText}>No reviews yet</Text></View>
            )}
          </View>
        )}

        <View style={{ height: 50 }} />
      </Animated.ScrollView>
    </Animated.View>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Brand.background },
  flameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  vibeTagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.primary + '12',
    borderWidth: 1,
    borderColor: Brand.primary + '30',
  },
  vibeTagText: {
    fontSize: 11,
    fontFamily: Font.semibold,
    color: Brand.primary,
  },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 40 },

  // ── Top bar ──
  topBar: {
    position: 'absolute', top: STATUS_H, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, zIndex: 30,
  },
  topBarBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  topBarTitle: {
    fontSize: 15, fontFamily: Font.semibold, color: 'rgba(255,255,255,0.85)', letterSpacing: 0.5,
  },

  // ═══ 1. HERO — layered gradient atmosphere ═══
  heroWrapper: {
    height: COVER_H, overflow: 'hidden', position: 'relative',
  },
  heroBg: {
    ...StyleSheet.absoluteFillObject,
  },
  heroGradient: {
    flex: 1, overflow: 'hidden',
  },
  // Frosted blur overlay
  heroBlur: {
    ...StyleSheet.absoluteFillObject,
  },

  // Atmospheric orbs (micro highlights)
  heroOrb1: {
    position: 'absolute', top: -30, right: -50,
    width: 220, height: 220, borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.07)',
  },
  heroOrb2: {
    position: 'absolute', top: 80, left: -40,
    width: 160, height: 160, borderRadius: 80,
    backgroundColor: 'rgba(200,148,42,0.08)',
  },
  heroOrb3: {
    position: 'absolute', bottom: 10, right: 30,
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  heroOrb4: {
    position: 'absolute', top: 40, left: SCREEN_W * 0.55,
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: 'rgba(194,75,110,0.06)',
  },
  heroCurve: {
    position: 'absolute', bottom: -1, left: 0, right: 0, height: 80,
  },

  // Stories carousel
  storiesSection: {
    position: 'absolute', bottom: 40, left: 0, right: 0, zIndex: 5,
  },
  storyCard: {
    width: STORY_CARD_W, height: STORY_CARD_H, borderRadius: 22, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 20, elevation: 8,
  },
  storyCardGrad: {
    flex: 1, padding: 14, justifyContent: 'space-between',
  },
  storyCardShine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 60,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderTopLeftRadius: 22, borderTopRightRadius: 22,
  },
  storyCardIconWrap: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  storyCardTitle: { fontSize: 13, fontFamily: Font.bold, color: '#FFF', lineHeight: 17, marginBottom: 3 },
  storyCardMeta: { fontSize: 10, fontFamily: Font.medium, color: 'rgba(255,255,255,0.65)' },

  // ═══ 4. AVATAR — prominent with glow ═══
  avatarSection: {
    alignItems: 'center', marginTop: -AVATAR_SIZE / 2 - 4, zIndex: 20, marginBottom: 4,
  },
  avatarGlow: {
    display: 'none',
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarRing: {
    width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2,
    padding: 3.5, alignItems: 'center', justifyContent: 'center',
  },
  avatarInner: {
    width: AVATAR_SIZE - 7, height: AVATAR_SIZE - 7, borderRadius: (AVATAR_SIZE - 7) / 2,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  avatarLetter: { fontSize: 40, fontFamily: Font.displayBold, color: Brand.primary },
  verifiedBadge: { position: 'absolute', bottom: 2, right: 0 },
  verifiedInner: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: Brand.background,
    shadowColor: Brand.accent, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },

  // ═══ 8. TYPOGRAPHY ═══
  profileInfo: { alignItems: 'center', paddingHorizontal: Spacing.screen, marginTop: 6 },
  userName: {
    fontSize: 28, fontFamily: Font.displayBold, color: Brand.text, letterSpacing: -0.5,
  },
  userHandle: {
    fontSize: 14, fontFamily: Font.medium, color: Brand.textTertiary, marginTop: 1, letterSpacing: 0.3,
  },
  userBio: {
    fontSize: 15, fontFamily: Font.regular, color: Brand.textSecondary, textAlign: 'center',
    marginTop: 10, lineHeight: 22, paddingHorizontal: 16,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  locationText: { fontSize: 13, fontFamily: Font.semibold, color: Brand.primary },

  // ═══ 2. STATS — glass card ═══
  statsCard: { marginTop: 22, marginHorizontal: Spacing.screen },
  statsGlass: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: 22, paddingVertical: 20,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)',
    shadowColor: '#7A6050', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.08, shadowRadius: 30, elevation: 6,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 24, fontFamily: Font.displayBold, color: Brand.primary, letterSpacing: -0.3 },
  statLabel: { fontSize: 11, fontFamily: Font.medium, color: Brand.textTertiary, marginTop: 3, textTransform: 'uppercase' as const, letterSpacing: 0.6 },
  statDivider: { width: 1, height: 32, backgroundColor: Brand.border + '80' },

  // ═══ 5. BUTTONS ═══
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: Spacing.screen, marginTop: 20 },
  msgBtn: { flex: 1, borderRadius: BorderRadius.full, overflow: 'hidden' },
  msgBtnGrad: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: 50, borderRadius: BorderRadius.full, gap: 8,
    shadowColor: Brand.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 6,
  },
  msgBtnShine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 24,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderTopLeftRadius: BorderRadius.full, borderTopRightRadius: BorderRadius.full,
  },
  msgBtnText: { fontSize: 16, fontFamily: Font.bold, color: '#FFF', letterSpacing: 0.3 },
  circleBtn: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1.5, borderColor: Brand.primary + '40',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Brand.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 3,
  },
  circleBtnMuted: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: Brand.surfaceSecondary,
    borderWidth: 1, borderColor: Brand.border + '60',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#7A6050', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 2,
  },

  // ═══ 6. INTERESTS — tinted pills ═══
  interestsRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
    paddingHorizontal: Spacing.screen, marginTop: 20, justifyContent: 'center',
  },
  interestPill: {
    paddingHorizontal: 18, paddingVertical: 9, borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: Brand.primary + '15',
  },
  interestText: { fontSize: 13, fontFamily: Font.semibold, color: Brand.primary },

  // ═══ FACTS — glass info cards ═══
  factsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: Spacing.screen, marginTop: 16 },
  factCard: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 18, paddingVertical: 16, alignItems: 'center', gap: 5,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
    shadowColor: '#7A6050', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.06, shadowRadius: 16, elevation: 3,
  },
  factIconCircle: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  factValue: { fontSize: 14, fontFamily: Font.bold, color: Brand.text },
  factLabel: { fontSize: 10, fontFamily: Font.medium, color: Brand.textTertiary, textTransform: 'uppercase' as const, letterSpacing: 0.5 },

  // ═══ TAB BAR — segmented glass ═══
  tabBar: {
    flexDirection: 'row', marginTop: 24, marginHorizontal: Spacing.screen,
    backgroundColor: 'rgba(242,236,228,0.7)',
    borderRadius: 18, padding: 4,
    borderWidth: 1, borderColor: Brand.border + '50',
  },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 12, borderRadius: 14,
  },
  tabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#7A6050', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 3,
  },
  tabText: { fontSize: 13, fontFamily: Font.semibold, color: Brand.textTertiary },
  tabTextActive: { color: Brand.primary, fontFamily: Font.bold },

  // ═══ GRID ═══
  grid: {
    flexDirection: 'row', flexWrap: 'wrap', marginTop: 16, gap: GRID_GAP, paddingHorizontal: Spacing.screen,
  },
  gridItem: {
    width: (SCREEN_W - Spacing.screen * 2 - GRID_GAP * 2) / 3, aspectRatio: 1,
    borderRadius: 16, overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 3,
  },
  gridItemGrad: { flex: 1, padding: 8, justifyContent: 'flex-end' },
  gridCatBadge: {
    position: 'absolute', top: 7, left: 7,
    width: 22, height: 22, borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  gridItemTitle: { fontSize: 11, fontFamily: Font.bold, color: '#FFF', lineHeight: 14 },
  gridItemMeta: { fontSize: 9, fontFamily: Font.medium, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  // ═══ ACTIVITY + REVIEWS ═══
  listSection: { paddingHorizontal: Spacing.screen, marginTop: 16, gap: 10 },
  activityCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 18, padding: 16, gap: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
    shadowColor: '#7A6050', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2,
  },
  activityDot: { width: 10, height: 10, borderRadius: 5 },
  activityTitle: { fontSize: 15, fontFamily: Font.semibold, color: Brand.text, marginBottom: 4 },
  activityMeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  activityDate: { fontSize: 12, fontFamily: Font.medium, color: Brand.textTertiary },
  activityStatus: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: BorderRadius.full },
  activityStatusText: { fontSize: 10, fontFamily: Font.bold },
  activityMatch: { fontSize: 12, fontFamily: Font.medium, color: Brand.textTertiary, marginTop: 3 },
  ratingBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: Brand.warningLight, paddingHorizontal: 9, paddingVertical: 5, borderRadius: BorderRadius.full,
  },
  ratingBadgeText: { fontSize: 12, fontFamily: Font.bold, color: Brand.accent },

  reviewCard: {
    backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 20, padding: 18,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)',
    shadowColor: '#7A6050', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 2,
  },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  reviewAvatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  reviewAvatarLetter: { fontSize: 15, fontFamily: Font.bold },
  reviewName: { fontSize: 14, fontFamily: Font.semibold, color: Brand.text },
  reviewStars: { flexDirection: 'row', gap: 1, marginTop: 2 },
  reviewDate: { fontSize: 11, fontFamily: Font.medium, color: Brand.textTertiary },
  reviewText: { fontSize: 14, fontFamily: Font.regular, color: Brand.textSecondary, lineHeight: 21, fontStyle: 'italic' },

  empty: { alignItems: 'center', paddingVertical: 40, gap: 10 },
  emptyText: { fontSize: 15, fontFamily: Font.medium, color: Brand.textTertiary },
});

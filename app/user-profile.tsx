import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  FlatList,
  Share,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Reanimated, {
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  interpolate,
  Extrapolation,
  withTiming,
  withSpring,
  withDelay,
  runOnJS,
} from 'react-native-reanimated';
import { MotiView } from 'moti';
import { Brand, Font, BorderRadius, Spacing, Springs } from '../constants/theme';
import { showToast } from '../components/ui/Toast';
import { FlameDisplay } from '../components/ui/FlameRating';
import { ReviewService } from '../services/reviews';
import { getVibeTagById } from '../constants/reviews';
import { getUserById, getActivityHistory, MOCK_STORIES } from '../constants/mockData';
import GlassNavbar, { GLASS_NAVBAR_HEIGHT } from '../components/ui/GlassNavbar';
import { useUserProfile } from '../hooks/useSupabase';

const { width: SCREEN_W } = Dimensions.get('window');
const STATUS_H = Platform.OS === 'ios' ? 56 : 40;
const STORY_CARD_W = 130;
const STORY_CARD_H = 185;
const AVATAR_SIZE = 104;
const COVER_H = 300;
const GRID_GAP = 6;

// ── Dark surface token ──
const GLASS_DARK = 'rgba(42, 20, 30, 0.72)';
const GLASS_DARK_BORDER = 'rgba(255,255,255,0.10)';
const GLASS_DARK_SHINE = 'rgba(255,255,255,0.06)';
const ORB_BG = '#2A1520';

const CATEGORY_COLORS: Record<string, string> = {
  hangout: Brand.hangout,
  ride: Brand.ride,
  tickets: Brand.tickets,
  event: Brand.event,
  service: Brand.service,
  activity: Brand.activity,
};
const CATEGORY_ICONS: Record<string, string> = {
  hangout: 'people',
  ride: 'car-sport',
  tickets: 'ticket',
  event: 'sparkles',
  service: 'briefcase',
  activity: 'fitness',
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// PulsingRing — active indicator
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function PulsingRing({ size }: { size: number }) {
  return (
    <MotiView
      from={{ opacity: 0.7, scale: 1 }}
      animate={{ opacity: 0, scale: 1.35 }}
      transition={{ type: 'timing', duration: 1600, loop: true }}
      style={{
        position: 'absolute',
        width: size + 14,
        height: size + 14,
        borderRadius: (size + 14) / 2,
        borderWidth: 2,
        borderColor: Brand.primary,
        top: -7,
        left: -7,
      }}
    />
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// AnimatedCounter
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function AnimatedCounter({ value }: { value: number | string }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 8 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'spring', damping: 18, stiffness: 140 }}
    >
      <Text style={s.statNumber}>{value}</Text>
    </MotiView>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Story Carousel Card — dark glass
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function StoryCard({ story, index }: { story: any; index: number }) {
  const color = CATEGORY_COLORS[story.category] || Brand.primary;

  return (
    <MotiView
      from={{ opacity: 0, scale: 0.82, translateY: 10 }}
      animate={{ opacity: 1, scale: 1, translateY: 0 }}
      transition={{ type: 'spring', delay: index * 80, damping: 16, stiffness: 130 }}
      style={s.storyCard}
    >
      <LinearGradient
        colors={[color + 'EE', color + '99']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={s.storyCardGrad}
      >
        <View style={s.storyCardShine} pointerEvents="none" />
        <View style={s.storyCardIconWrap}>
          <Ionicons name={(CATEGORY_ICONS[story.category] || 'layers') as any} size={18} color="#FFF" />
        </View>
        <View>
          <Text style={s.storyCardTitle} numberOfLines={2}>{story.title}</Text>
          <Text style={s.storyCardMeta}>{story.time}</Text>
        </View>
      </LinearGradient>
    </MotiView>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Gradient divider
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function GradientDivider() {
  return (
    <LinearGradient
      colors={['transparent', 'rgba(255,255,255,0.12)', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={s.gradientDivider}
      pointerEvents="none"
    />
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

  const mockUser = getUserById(userId || '1');
  const user = supaProfile
    ? {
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
      }
    : mockUser;

  const activities = getActivityHistory(userId || '1');
  const userStories = MOCK_STORIES.filter(st => st.userId === (userId || '1'));

  const [activeTab, setActiveTab] = useState<TabId>('stories');
  const [topTags, setTopTags] = useState<{ tag: string; count: number }[]>([]);
  const [flameAvg, setFlameAvg] = useState<{ average: number; total: number }>({ average: 0, total: 0 });
  const [contentMounted, setContentMounted] = useState(false);

  // Reanimated scroll value
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });

  useEffect(() => {
    const t = setTimeout(() => setContentMounted(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!userId) return;
    ReviewService.getTopTags(userId, 3).then(setTopTags).catch(() => {});
    ReviewService.getAverageFlame(userId).then(setFlameAvg).catch(() => {});
  }, [userId]);

  const avgRating = useMemo(() => {
    const rated = activities.filter(a => a.rating !== null);
    if (!rated.length) return 0;
    return rated.reduce((sum, a) => sum + (a.rating || 0), 0) / rated.length;
  }, [activities]);

  const completedCount = activities.filter(a => a.status === 'completed').length;

  const handleMessage = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: '/chat', params: { userId: user?.id || '1', userName: user?.name || 'User' } });
  }, [user, router]);

  // Scroll-aware cover parallax
  const coverStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, 200], [0, -50], Extrapolation.CLAMP) },
      { scale: interpolate(scrollY.value, [-100, 0], [1.15, 1], Extrapolation.CLAMP) },
    ],
  }));

  // Mini header opacity (appears after scroll)
  const miniHeaderStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [160, 220], [0, 1], Extrapolation.CLAMP),
  }));

  if (!user) {
    return (
      <View style={[s.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: 16, fontFamily: Font.medium }}>
          User not found
        </Text>
      </View>
    );
  }

  const storiesToShow = userStories.length > 0 ? userStories : MOCK_STORIES.slice(0, 4);
  const gridStories = userStories.length > 0 ? userStories : MOCK_STORIES.slice(0, 6);

  return (
    <View style={s.container}>
      {/* ── Atmospheric background orbs (behind everything) ── */}
      <View style={s.bgOrb1} pointerEvents="none" />
      <View style={s.bgOrb2} pointerEvents="none" />
      <View style={s.bgOrb3} pointerEvents="none" />

      {/* ── GlassNavbar (scroll-aware) ── */}
      <GlassNavbar scrollY={scrollY} dark>
        {/* Back button */}
        <TouchableOpacity
          style={s.navPill}
          onPress={() => (router.canGoBack() ? router.back() : router.push('/(tabs)'))}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={20} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>

        {/* Mini header — appears on scroll */}
        <Reanimated.View style={[s.miniHeader, miniHeaderStyle]}>
          <View style={s.miniAvatar}>
            <Text style={s.miniAvatarLetter}>{user.name.charAt(0)}</Text>
          </View>
          <Text style={s.miniName} numberOfLines={1}>{user.name}</Text>
        </Reanimated.View>

        <View style={{ flex: 1 }} />

        {/* Share button */}
        <TouchableOpacity
          style={s.navPill}
          onPress={() => Share.share({ message: `Check out ${user.name}'s profile on TawTaw!` })}
          activeOpacity={0.7}
        >
          <Ionicons name="share-outline" size={19} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>

        {/* Options */}
        <TouchableOpacity
          style={[s.navPill, { marginLeft: 8 }]}
          onPress={() =>
            Alert.alert('Options', '', [
              { text: 'Report', style: 'destructive' },
              { text: 'Block', style: 'destructive' },
              { text: 'Cancel', style: 'cancel' },
            ])
          }
          activeOpacity={0.7}
        >
          <Ionicons name="ellipsis-horizontal" size={18} color="rgba(255,255,255,0.9)" />
        </TouchableOpacity>
      </GlassNavbar>

      {/* ── Scrollable content ── */}
      <Reanimated.ScrollView
        style={s.scrollView}
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces
        scrollEventThrottle={16}
        onScroll={scrollHandler}
      >
        {/* ════════════════════════════════════
            HERO — gradient atmosphere + stories
        ════════════════════════════════════ */}
        <Reanimated.View style={[s.heroWrapper, coverStyle]}>
          {/* Background gradient */}
          <LinearGradient
            colors={['#1A0B10', '#2E1020', Brand.primaryDark, '#3D1528']}
            locations={[0, 0.3, 0.65, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {/* Atmospheric orbs */}
          <View style={s.heroOrb1} pointerEvents="none" />
          <View style={s.heroOrb2} pointerEvents="none" />
          <View style={s.heroOrb3} pointerEvents="none" />
          <View style={s.heroOrb4} pointerEvents="none" />
          {/* Fade into bg */}
          <LinearGradient
            colors={['transparent', ORB_BG + 'CC', ORB_BG]}
            locations={[0.3, 0.7, 1]}
            style={s.heroCurve}
            pointerEvents="none"
          />
          {/* Stories carousel */}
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
        </Reanimated.View>

        {/* ════════════════════════════════════
            AVATAR HERO — glass card with pulsing ring
        ════════════════════════════════════ */}
        <MotiView
          from={{ opacity: 0, scale: 0.75, translateY: 16 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 80, damping: 14, stiffness: 120, mass: 0.6 }}
          style={s.avatarSection}
        >
          {/* Glow halo behind avatar */}
          <View style={s.avatarGlowHalo} pointerEvents="none" />
          <View style={s.avatarWrap}>
            {/* Pulsing ring — active user indicator */}
            <PulsingRing size={AVATAR_SIZE} />
            <LinearGradient colors={Brand.gradient as any} style={s.avatarRing}>
              <View style={s.avatarInner}>
                <Text style={s.avatarLetter}>{user.name.charAt(0)}</Text>
              </View>
            </LinearGradient>
            {/* Verified badge */}
            <View style={s.verifiedBadge}>
              <LinearGradient colors={[Brand.accent, Brand.accentLight]} style={s.verifiedInner}>
                <Ionicons name="checkmark" size={11} color="#FFF" />
              </LinearGradient>
            </View>
          </View>
        </MotiView>

        {/* ════════════════════════════════════
            PROFILE INFO — name, handle, bio, location
        ════════════════════════════════════ */}
        <View style={s.profileInfo}>
          <MotiView
            from={{ opacity: 0, translateY: 14 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', delay: 140, damping: 18, stiffness: 130 }}
          >
            <Text style={s.userName}>{user.name}</Text>
          </MotiView>

          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', delay: 200, duration: 380 }}
          >
            <Text style={s.userHandle}>@{user.name.toLowerCase()}</Text>
          </MotiView>

          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', delay: 260, duration: 380 }}
          >
            <Text style={s.userBio}>{user.bio}</Text>
          </MotiView>

          <MotiView
            from={{ opacity: 0, translateY: 8 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', delay: 320, duration: 340 }}
            style={s.locationRow}
          >
            <Ionicons name="location" size={13} color={Brand.primary} />
            <Text style={s.locationText}>{user.location}</Text>
          </MotiView>

          {/* Flame + vibe tags */}
          {(flameAvg.average > 0 || topTags.length > 0) && (
            <MotiView
              from={{ opacity: 0, translateY: 8 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'timing', delay: 380, duration: 340 }}
              style={s.flameBadgeRow}
            >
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
            </MotiView>
          )}
        </View>

        {/* ════════════════════════════════════
            STATS — glass-morphism card
        ════════════════════════════════════ */}
        <MotiView
          from={{ opacity: 0, scale: 0.94, translateY: 12 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 200, damping: 18, stiffness: 130 }}
          style={s.statsCard}
        >
          <View style={s.statsGlass}>
            {/* Top shine */}
            <View style={s.statsShine} pointerEvents="none" />
            {[
              { val: user.storiesPosted, label: 'Stories' },
              { val: user.meetups, label: 'Meetups' },
              { val: flameAvg.average > 0 ? flameAvg.average.toFixed(1) : user.score, label: 'Karma' },
            ].map((stat, i) => (
              <React.Fragment key={i}>
                {i > 0 && <View style={s.statDivider} />}
                <View style={s.statItem}>
                  <AnimatedCounter value={stat.val} />
                  <Text style={s.statLabel}>{stat.label}</Text>
                </View>
              </React.Fragment>
            ))}
          </View>
        </MotiView>

        {/* ════════════════════════════════════
            ACTION BUTTONS — glass surface + gradient primary
        ════════════════════════════════════ */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 260, damping: 18, stiffness: 130 }}
          style={s.actionRow}
        >
          {/* Message — gradient primary */}
          <TouchableOpacity
            onPress={handleMessage}
            activeOpacity={0.82}
            style={s.msgBtn}
          >
            <LinearGradient
              colors={Brand.gradient as any}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={s.msgBtnGrad}
            >
              <View style={s.msgBtnShine} pointerEvents="none" />
              <Ionicons name="chatbubble" size={16} color="#FFF" />
              <Text style={s.msgBtnText}>Message</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* Friend request — glass pill */}
          <TouchableOpacity
            style={s.glassCircleBtn}
            activeOpacity={0.72}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              showToast('Friend request sent!', 'done');
            }}
          >
            <View style={s.glassCircleBtnInner} pointerEvents="none" />
            <Ionicons name="person-add-outline" size={18} color={Brand.primary} />
          </TouchableOpacity>

          {/* Share — muted glass */}
          <TouchableOpacity
            style={s.glassCircleBtnMuted}
            activeOpacity={0.72}
            onPress={() => Share.share({ message: `Check out ${user.name}'s profile on TawTaw!` })}
          >
            <View style={s.glassCircleBtnInner} pointerEvents="none" />
            <Ionicons name="share-outline" size={18} color="rgba(255,255,255,0.55)" />
          </TouchableOpacity>
        </MotiView>

        <GradientDivider />

        {/* ════════════════════════════════════
            INTERESTS — glass chips with category tints
        ════════════════════════════════════ */}
        <View style={s.interestsRow}>
          {user.interests.map((interest: string, i: number) => (
            <MotiView
              key={i}
              from={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', delay: 60 + i * 55, damping: 16, stiffness: 140 }}
            >
              <LinearGradient
                colors={[Brand.primary + '22', Brand.primary + '0A']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.interestPill}
              >
                <View style={s.interestPillShine} pointerEvents="none" />
                <Text style={s.interestText}>{interest}</Text>
              </LinearGradient>
            </MotiView>
          ))}
        </View>

        <GradientDivider />

        {/* ════════════════════════════════════
            FACTS — glass info cards
        ════════════════════════════════════ */}
        <View style={s.factsRow}>
          {[
            { icon: 'chatbubble-outline' as const, val: user.replyTime, label: 'Reply', tint: Brand.accent },
            { icon: 'calendar-outline' as const, val: user.joinedDate, label: 'Joined', tint: Brand.primary },
            { icon: 'shield-checkmark-outline' as const, val: 'High', label: 'Trust', tint: Brand.success },
          ].map((f, i) => (
            <MotiView
              key={i}
              from={{ opacity: 0, translateY: 14 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', delay: 80 + i * 80, damping: 18, stiffness: 130 }}
              style={s.factCard}
            >
              <View style={s.factCardShine} pointerEvents="none" />
              <View style={[s.factIconCircle, { backgroundColor: f.tint + '18' }]}>
                <Ionicons name={f.icon} size={16} color={f.tint} />
              </View>
              <Text style={s.factValue}>{f.val}</Text>
              <Text style={s.factLabel}>{f.label}</Text>
            </MotiView>
          ))}
        </View>

        <GradientDivider />

        {/* ════════════════════════════════════
            TAB BAR — dark glass with sliding pill indicator
        ════════════════════════════════════ */}
        <MotiView
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ type: 'timing', delay: 300, duration: 380 }}
          style={s.tabBarWrap}
        >
          <View style={s.tabBar}>
            {(['stories', 'activity', 'reviews'] as TabId[]).map(tab => {
              const active = activeTab === tab;
              return (
                <TouchableOpacity
                  key={tab}
                  style={s.tab}
                  onPress={() => {
                    setActiveTab(tab);
                    if (Platform.OS !== 'web') Haptics.selectionAsync();
                  }}
                  activeOpacity={0.72}
                >
                  {active && (
                    <MotiView
                      layoutId="tabPill"
                      from={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ type: 'spring', damping: 18, stiffness: 160 }}
                      style={s.tabActivePill}
                    />
                  )}
                  <Ionicons
                    name={
                      tab === 'stories' ? 'grid' : tab === 'activity' ? 'time' : 'chatbubbles-outline'
                    }
                    size={17}
                    color={active ? Brand.primary : 'rgba(255,255,255,0.35)'}
                  />
                  <Text style={[s.tabText, active && s.tabTextActive]}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </MotiView>

        {/* ════════════════════════════════════
            TAB CONTENT
        ════════════════════════════════════ */}

        {/* Stories Grid */}
        {activeTab === 'stories' && (
          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 320 }}
            style={s.grid}
          >
            {gridStories.map((story, idx) => {
              const color = CATEGORY_COLORS[story.category] || Brand.primary;
              return (
                <MotiView
                  key={story.id}
                  from={{ opacity: 0, scale: 0.88 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: 'spring', delay: idx * 60, damping: 16, stiffness: 130 }}
                >
                  <TouchableOpacity
                    activeOpacity={0.82}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      router.push({ pathname: '/card-detail', params: { storyId: story.id } });
                    }}
                    style={s.gridItem}
                  >
                    <LinearGradient
                      colors={[color, color + '88']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={s.gridItemGrad}
                    >
                      <View style={s.gridItemShine} pointerEvents="none" />
                      <View style={s.gridCatBadge}>
                        <Ionicons
                          name={(CATEGORY_ICONS[story.category] || 'layers') as any}
                          size={10}
                          color="#FFF"
                        />
                      </View>
                      <Text style={s.gridItemTitle} numberOfLines={2}>{story.title}</Text>
                      <Text style={s.gridItemMeta}>{story.time}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </MotiView>
              );
            })}
          </MotiView>
        )}

        {/* Activity Timeline */}
        {activeTab === 'activity' && (
          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 320 }}
            style={s.listSection}
          >
            {activities.length > 0 ? (
              activities.map((a, idx) => {
                const color = CATEGORY_COLORS[a.category] || Brand.primary;
                const done = a.status === 'completed';
                return (
                  <MotiView
                    key={a.id}
                    from={{ opacity: 0, translateX: -14 }}
                    animate={{ opacity: 1, translateX: 0 }}
                    transition={{ type: 'spring', delay: idx * 70, damping: 18, stiffness: 130 }}
                    style={s.activityCard}
                  >
                    <View style={s.activityCardShine} pointerEvents="none" />
                    {/* Timeline dot */}
                    <View style={[s.activityDot, { backgroundColor: done ? Brand.success : color }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.activityTitle} numberOfLines={1}>{a.title}</Text>
                      <View style={s.activityMeta}>
                        <Text style={s.activityDate}>{a.date}</Text>
                        <View
                          style={[
                            s.activityStatus,
                            { backgroundColor: done ? Brand.success + '20' : color + '20' },
                          ]}
                        >
                          <Text style={[s.activityStatusText, { color: done ? Brand.success : color }]}>
                            {done ? 'Completed' : a.status === 'active' ? 'Active' : 'Cancelled'}
                          </Text>
                        </View>
                      </View>
                      {a.matchedUser && (
                        <Text style={s.activityMatch}>with {a.matchedUser.name}</Text>
                      )}
                    </View>
                    {a.rating !== null && (
                      <View style={s.ratingBadge}>
                        <Ionicons name="star" size={11} color={Brand.accent} />
                        <Text style={s.ratingBadgeText}>{a.rating}</Text>
                      </View>
                    )}
                  </MotiView>
                );
              })
            ) : (
              <View style={s.empty}>
                <Ionicons name="layers-outline" size={40} color="rgba(255,255,255,0.2)" />
                <Text style={s.emptyText}>No activity yet</Text>
              </View>
            )}
          </MotiView>
        )}

        {/* Reviews */}
        {activeTab === 'reviews' && (
          <MotiView
            from={{ opacity: 0, translateY: 10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 320 }}
            style={s.listSection}
          >
            {activities.filter(a => a.review).length > 0 ? (
              activities
                .filter(a => a.review)
                .map((a, idx) => {
                  const color = CATEGORY_COLORS[a.category] || Brand.primary;
                  return (
                    <MotiView
                      key={a.id}
                      from={{ opacity: 0, translateY: 12 }}
                      animate={{ opacity: 1, translateY: 0 }}
                      transition={{ type: 'spring', delay: idx * 80, damping: 18, stiffness: 130 }}
                      style={s.reviewCard}
                    >
                      <View style={s.reviewCardShine} pointerEvents="none" />
                      <View style={s.reviewHeader}>
                        <View style={[s.reviewAvatar, { backgroundColor: color + '25' }]}>
                          <Text style={[s.reviewAvatarLetter, { color }]}>
                            {a.matchedUser?.name?.charAt(0)}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.reviewName}>{a.matchedUser?.name}</Text>
                          <View style={s.reviewStars}>
                            {[1, 2, 3, 4, 5].map(n => (
                              <Ionicons
                                key={n}
                                name={n <= (a.rating || 0) ? 'star' : 'star-outline'}
                                size={11}
                                color={Brand.accent}
                              />
                            ))}
                          </View>
                        </View>
                        <Text style={s.reviewDate}>{a.date}</Text>
                      </View>
                      <Text style={s.reviewText}>"{a.review}"</Text>
                    </MotiView>
                  );
                })
            ) : (
              <View style={s.empty}>
                <Ionicons name="chatbubbles-outline" size={40} color="rgba(255,255,255,0.2)" />
                <Text style={s.emptyText}>No reviews yet</Text>
              </View>
            )}
          </MotiView>
        )}

        <View style={{ height: 60 }} />
      </Reanimated.ScrollView>
    </View>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2A1520',
  },

  // ── Background atmosphere orbs ──
  bgOrb1: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: Brand.primaryDark + '28',
  },
  bgOrb2: {
    position: 'absolute',
    top: COVER_H * 0.6,
    left: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: Brand.primary + '12',
  },
  bgOrb3: {
    position: 'absolute',
    bottom: 200,
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: Brand.accent + '08',
  },

  // ── Navbar ──
  navPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniHeader: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 12,
  },
  miniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Brand.primary + '30',
    borderWidth: 1,
    borderColor: Brand.primary + '60',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniAvatarLetter: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: Brand.primary,
  },
  miniName: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.9)',
    letterSpacing: 0.2,
  },

  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 40 },

  gradientDivider: {
    height: 1,
    marginHorizontal: Spacing.screen,
    marginVertical: 20,
  },

  // ── Hero ──
  heroWrapper: {
    height: COVER_H,
    overflow: 'hidden',
    position: 'relative',
  },
  heroOrb1: {
    position: 'absolute',
    top: -30,
    right: -50,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  heroOrb2: {
    position: 'absolute',
    top: 80,
    left: -40,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(228,87,78,0.10)',
  },
  heroOrb3: {
    position: 'absolute',
    bottom: 10,
    right: 30,
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  heroOrb4: {
    position: 'absolute',
    top: 40,
    left: SCREEN_W * 0.55,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(244,201,93,0.06)',
  },
  heroCurve: {
    position: 'absolute',
    bottom: -1,
    left: 0,
    right: 0,
    height: 100,
  },
  storiesSection: {
    position: 'absolute',
    bottom: 44,
    left: 0,
    right: 0,
    zIndex: 5,
  },

  // Story cards
  storyCard: {
    width: STORY_CARD_W,
    height: STORY_CARD_H,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 22,
    elevation: 10,
  },
  storyCardGrad: {
    flex: 1,
    padding: 14,
    justifyContent: 'space-between',
  },
  storyCardShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  storyCardIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyCardTitle: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: '#FFF',
    lineHeight: 17,
    marginBottom: 3,
  },
  storyCardMeta: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.65)',
  },

  // ── Avatar section ──
  avatarSection: {
    alignItems: 'center',
    marginTop: -(AVATAR_SIZE / 2) - 6,
    zIndex: 20,
    marginBottom: 4,
  },
  avatarGlowHalo: {
    position: 'absolute',
    width: AVATAR_SIZE + 40,
    height: AVATAR_SIZE + 40,
    borderRadius: (AVATAR_SIZE + 40) / 2,
    backgroundColor: Brand.primary + '18',
    top: -(20),
    left: -(20),
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarRing: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    padding: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: AVATAR_SIZE - 7,
    height: AVATAR_SIZE - 7,
    borderRadius: (AVATAR_SIZE - 7) / 2,
    backgroundColor: '#3A1D28',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  avatarLetter: {
    fontSize: 40,
    fontFamily: Font.displayBold,
    color: Brand.primaryLight,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 2,
    right: 0,
  },
  verifiedInner: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#2A1520',
    shadowColor: Brand.accent,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 5,
  },

  // ── Profile info ──
  profileInfo: {
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    marginTop: 8,
  },
  userName: {
    fontSize: 28,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  userHandle: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.38)',
    marginTop: 2,
    letterSpacing: 0.3,
  },
  userBio: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
    paddingHorizontal: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  locationText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: Brand.primary,
  },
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
    backgroundColor: Brand.primary + '18',
    borderWidth: 1,
    borderColor: Brand.primary + '35',
  },
  vibeTagText: {
    fontSize: 11,
    fontFamily: Font.semibold,
    color: Brand.primary,
  },

  // ── Stats card ──
  statsCard: {
    marginTop: 24,
    marginHorizontal: Spacing.screen,
  },
  statsGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GLASS_DARK,
    borderRadius: 22,
    paddingVertical: 22,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 30,
    elevation: 8,
  },
  statsShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 44,
    backgroundColor: GLASS_DARK_SHINE,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.38)',
    marginTop: 4,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },

  // ── Action buttons ──
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.screen,
    marginTop: 20,
  },
  msgBtn: {
    flex: 1,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  msgBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 50,
    borderRadius: BorderRadius.full,
    gap: 8,
  },
  msgBtnShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderTopLeftRadius: BorderRadius.full,
    borderTopRightRadius: BorderRadius.full,
  },
  msgBtnText: {
    fontSize: 16,
    fontFamily: Font.bold,
    color: '#FFF',
    letterSpacing: 0.3,
  },
  glassCircleBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Brand.primary + '18',
    borderWidth: 1.5,
    borderColor: Brand.primary + '45',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  glassCircleBtnMuted: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: GLASS_DARK,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  glassCircleBtnInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 24,
    backgroundColor: GLASS_DARK_SHINE,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },

  // ── Interests ──
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: Spacing.screen,
    justifyContent: 'center',
  },
  interestPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Brand.primary + '28',
    overflow: 'hidden',
  },
  interestPillShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderTopLeftRadius: BorderRadius.full,
    borderTopRightRadius: BorderRadius.full,
  },
  interestText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: Brand.primaryLight,
  },

  // ── Facts ──
  factsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: Spacing.screen,
  },
  factCard: {
    flex: 1,
    backgroundColor: GLASS_DARK,
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 5,
  },
  factCardShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 32,
    backgroundColor: GLASS_DARK_SHINE,
  },
  factIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  factValue: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.85)',
  },
  factLabel: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.35)',
    textTransform: 'uppercase' as const,
    letterSpacing: 0.6,
  },

  // ── Tab bar ──
  tabBarWrap: {
    marginHorizontal: Spacing.screen,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: GLASS_DARK,
    borderRadius: 18,
    padding: 4,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 12,
    borderRadius: 14,
    position: 'relative',
  },
  tabActivePill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  tabText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.32)',
  },
  tabTextActive: {
    color: Brand.primary,
    fontFamily: Font.bold,
  },

  // ── Stories grid ──
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    gap: GRID_GAP,
    paddingHorizontal: Spacing.screen,
  },
  gridItem: {
    width: (SCREEN_W - Spacing.screen * 2 - GRID_GAP * 2) / 3,
    aspectRatio: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  gridItemGrad: {
    flex: 1,
    padding: 8,
    justifyContent: 'flex-end',
  },
  gridItemShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  gridCatBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    width: 22,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridItemTitle: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: '#FFF',
    lineHeight: 14,
  },
  gridItemMeta: {
    fontSize: 9,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.65)',
    marginTop: 2,
  },

  // ── Activity + reviews ──
  listSection: {
    paddingHorizontal: Spacing.screen,
    marginTop: 16,
    gap: 10,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: GLASS_DARK,
    borderRadius: 18,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  activityCardShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 28,
    backgroundColor: GLASS_DARK_SHINE,
  },
  activityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  activityTitle: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.88)',
    marginBottom: 4,
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  activityDate: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.35)',
  },
  activityStatus: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  activityStatusText: {
    fontSize: 10,
    fontFamily: Font.bold,
  },
  activityMatch: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.35)',
    marginTop: 3,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Brand.accent + '18',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Brand.accent + '30',
  },
  ratingBadgeText: {
    fontSize: 12,
    fontFamily: Font.bold,
    color: Brand.accent,
  },

  reviewCard: {
    backgroundColor: GLASS_DARK,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: GLASS_DARK_BORDER,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  reviewCardShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 32,
    backgroundColor: GLASS_DARK_SHINE,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  reviewAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAvatarLetter: {
    fontSize: 15,
    fontFamily: Font.bold,
  },
  reviewName: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.85)',
  },
  reviewStars: {
    flexDirection: 'row',
    gap: 1,
    marginTop: 2,
  },
  reviewDate: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.30)',
  },
  reviewText: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 21,
    fontStyle: 'italic',
  },

  empty: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 10,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.25)',
  },
});

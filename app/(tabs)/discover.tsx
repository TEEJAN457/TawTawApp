import React, { useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Pressable,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import LottieView from 'lottie-react-native';
import { MotiView } from 'moti';
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Brand, Font, BorderRadius, Spacing, Springs } from '../../constants/theme';
import { showToast } from '../../components/ui/Toast';
import { getDecayFromString, getDecayFromTimestamp } from '../../utils/decay';
import { MOCK_STORIES, MOCK_USERS } from '../../constants/mockData';
import { CATEGORIES } from '../../constants/categories';
import { useDiscoverFeed, useLocation } from '../../hooks/useSupabase';
import { FeedStory } from '../../services/feed';
import BrandAvatar from '../../components/ui/BrandAvatar';
import BrandButton from '../../components/ui/BrandButton';
import { CategoryIcon } from '../../components/icons/CategoryIcons';
import { Animations } from '../../components/ui/LottieAnimations';
import { BlurhashImage } from '../../components/ui/BlurhashImage';
import { LiquidGlassCard } from '../../components/ui/LiquidGlassView';
import GlassNavbar, { GLASS_NAVBAR_HEIGHT } from '../../components/ui/GlassNavbar';
import { BurningTimerInline } from '../../components/ui/BurningTimer';
import { KarmaBadgeRow } from '../../components/ui/KarmaBadges';
import { SkeletonCard } from '../../components/ui/Skeleton';
import CharacterReveal from '../../components/ui/CharacterReveal';
import PulsingRing from '../../components/ui/PulsingRing';

const CATEGORY_COLORS: Record<string, string> = {
  hangout: Brand.hangout,
  ride: Brand.ride,
  tickets: Brand.tickets,
  event: Brand.event,
  service: Brand.service,
  activity: Brand.activity,
};

// Placeholder images for cards (category-based)
const CARD_IMAGES: Record<string, string> = {
  hangout: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=600&h=400&fit=crop',
  ride: 'https://images.unsplash.com/photo-1449965408869-ebd3fee7b519?w=600&h=400&fit=crop',
  tickets: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&h=400&fit=crop',
  event: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=600&h=400&fit=crop',
  service: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=600&h=400&fit=crop',
  activity: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600&h=400&fit=crop',
};

const STATUS_H = Platform.OS === 'ios' ? 54 : 38;

// ─── Live Now Bubble (Animated) ───
function LiveBubble({ user, minutesLeft, index }: { user: any; minutesLeft: number; index: number }) {
  const router = useRouter();
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.8, translateY: 16 }}
      animate={{ opacity: 1, scale: 1, translateY: 0 }}
      transition={{
        type: 'spring',
        delay: index * 80,
        damping: 14,
        stiffness: 140,
      }}
    >
      <TouchableOpacity
        style={styles.liveBubble}
        activeOpacity={0.8}
        onPress={() => router.push(`/user-profile?userId=${user.id}`)}
      >
        <PulsingRing size={62} active colors={Brand.gradient}>
          <View style={styles.liveBubbleAvatar}>
            <Text style={styles.liveBubbleInitial}>
              {user.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        </PulsingRing>
        <View style={styles.liveBubbleBadge}>
          <Text style={styles.liveBubbleBadgeText}>{minutesLeft}m left</Text>
        </View>
        <Text style={styles.liveBubbleName} numberOfLines={1}>{user.name}</Text>
      </TouchableOpacity>
    </MotiView>
  );
}

// ─── Story Card (Reanimated + MotiView) ───
interface StoryCardProps {
  story: any;
  index: number;
  onPress: () => void;
  onRequestAccess?: () => void;
}

function StoryCard({ story, index, onPress, onRequestAccess }: StoryCardProps) {
  const scaleAnim = useSharedValue(1);
  const [liked, setLiked] = useState(false);

  const color = CATEGORY_COLORS[story.category] || Brand.primary;
  const imageUri = story.media_url || CARD_IMAGES[story.category] || CARD_IMAGES.hangout;

  // Story decay — visual aging
  const decay = story.expires_at
    ? getDecayFromTimestamp(story.expires_at, story.created_at)
    : getDecayFromString(story.expiresIn || '24h left');

  const pressedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scaleAnim.value }],
  }));

  const onPressIn = () => {
    scaleAnim.value = withSpring(0.975, Springs.button);
  };

  const onPressOut = () => {
    scaleAnim.value = withSpring(1, Springs.button);
  };

  const toggleLike = () => {
    setLiked(!liked);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // Mock badges for display (real data would come from story.badges)
  const displayBadges: string[] = story.badges || [];

  return (
    <MotiView
      from={{ opacity: 0, translateY: 30 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{
        type: 'spring',
        delay: index * 90,
        damping: 16,
        stiffness: 130,
      }}
      style={styles.cardWrapper}
    >
      <ReAnimated.View style={pressedStyle}>
        <Pressable onPressIn={onPressIn} onPressOut={onPressOut} onPress={onPress}>
          <LiquidGlassCard style={styles.card}>
            {/* Category accent line at top */}
            <LinearGradient
              colors={[color, color + '00']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.cardAccentLine}
              pointerEvents="none"
            />

            {/* Hero Image with blurhash loading */}
            <View style={styles.cardImageContainer}>
              <BlurhashImage
                uri={imageUri}
                category={story.category}
                style={styles.cardImage}
                containerStyle={{ width: '100%', height: '100%' }}
              />
              {/* Multi-stop gradient overlay for premium readability */}
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.35)', 'rgba(10,4,8,0.55)']}
                locations={[0, 0.4, 0.75, 1]}
                style={styles.cardImageOverlay}
                pointerEvents="none"
              />
              {/* Distance Badge */}
              <View style={styles.distanceBadge}>
                <Ionicons name="location" size={12} color="#FFFFFF" />
                <Text style={styles.distanceBadgeText}>{story.distance}</Text>
              </View>
              {/* Favorite Button */}
              <TouchableOpacity
                style={styles.favoriteBtn}
                onPress={toggleLike}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={liked ? 'heart' : 'heart-outline'}
                  size={20}
                  color={liked ? Brand.pink : '#FFFFFF'}
                />
              </TouchableOpacity>
            </View>

            {/* Card Content */}
            <View style={styles.cardContent}>
              {/* User Row */}
              <View style={styles.userRow}>
                <BrandAvatar
                  name={story.userName}
                  size={40}
                  ringColors={[color, color + 'AA'] as const}
                  karmaScore={story.userScore}
                />
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{story.userName}</Text>
                  <Text style={styles.userRole}>Verified Host</Text>
                </View>
                {/* Burning timer inline */}
                <BurningTimerInline
                  expiresIn={story.expiresIn || '2h left'}
                  category={story.category}
                />
              </View>

              {/* Karma Badge Row */}
              {displayBadges.length > 0 && (
                <KarmaBadgeRow badges={displayBadges} size="sm" maxShow={4} />
              )}

              {/* Title & Description */}
              <Text style={styles.cardTitle}>{story.title}</Text>
              <Text style={styles.cardDescription} numberOfLines={2}>
                {story.description}
              </Text>

              {/* Info Chips */}
              <View style={styles.infoRow}>
                <View style={styles.infoChip}>
                  <Ionicons name="time-outline" size={13} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.infoChipText}>{story.expiresIn}</Text>
                </View>
                <View style={styles.infoChip}>
                  <Ionicons name="people-outline" size={13} color="rgba(255,255,255,0.4)" />
                  <Text style={styles.infoChipText}>
                    {story.seats} {story.seats === 1 ? 'spot left' : 'spots left'}
                  </Text>
                </View>
                {story.price === 0 && (
                  <View style={[styles.infoChip, styles.infoChipHighlight]}>
                    <Text style={styles.infoChipHighlightText}>FREE</Text>
                  </View>
                )}
              </View>

              {/* CTA Button */}
              <BrandButton
                title="Request Access"
                onPress={onRequestAccess || onPress}
                size="md"
                fullWidth
              />
            </View>
          </LiquidGlassCard>
        </Pressable>
      </ReAnimated.View>
    </MotiView>
  );
}

export default function DiscoverScreen() {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  // Reanimated scroll position for GlassNavbar
  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  // Animated search border on focus
  const searchBorderAnim = useSharedValue(0);
  const searchBorderStyle = useAnimatedStyle(() => ({
    borderColor: searchBorderAnim.value === 1
      ? Brand.primary + '66'
      : 'rgba(255,255,255,0.08)',
    shadowOpacity: interpolate(searchBorderAnim.value, [0, 1], [0, 0.25], Extrapolation.CLAMP),
    shadowRadius: interpolate(searchBorderAnim.value, [0, 1], [0, 12], Extrapolation.CLAMP),
    shadowColor: Brand.primary,
  }));

  const handleSearchFocus = () => {
    setSearchFocused(true);
    searchBorderAnim.value = withTiming(1, { duration: 250 });
  };

  const handleSearchBlur = () => {
    setSearchFocused(false);
    searchBorderAnim.value = withTiming(0, { duration: 250 });
  };

  const allFilters = useMemo(
    () => [{ id: 'all', label: 'All', icon: '' }, ...CATEGORIES],
    [],
  );

  // ── Real Supabase data with smart ranking ──
  const { location } = useLocation();
  const {
    stories: realStories,
    loading: feedLoading,
    refresh: refreshFeed,
  } = useDiscoverFeed(
    location?.lat ?? null,
    location?.lng ?? null,
    selectedFilter,
    searchText,
  );

  // Convert feed stories to the shape discover cards expect, fallback to mock
  const filteredStories = useMemo(() => {
    if (realStories.length > 0) {
      return realStories.map((s: FeedStory) => ({
        id: s.id,
        userId: s.user_id,
        userName: s.user_name,
        category: s.category,
        title: s.title,
        description: s.description || '',
        distance: s.distance_label,
        time: s.time_ago,
        seats: s.seats,
        price: s.price,
        latitude: s.latitude,
        longitude: s.longitude,
        expiresIn: s.expires_label,
        mediaType: s.media_type as any,
      }));
    }
    // Fallback to mock data when no real stories
    let stories = MOCK_STORIES;
    if (selectedFilter !== 'all') {
      stories = stories.filter((s) => s.category === selectedFilter);
    }
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      stories = stories.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.userName.toLowerCase().includes(q),
      );
    }
    return stories;
  }, [realStories, selectedFilter, searchText]);

  // Live now — users with active stories (real data or mock fallback)
  const liveNowUsers = useMemo(() => {
    if (realStories.length > 0) {
      // Deduplicate by user, show users with active stories
      const seen = new Set<string>();
      return realStories
        .filter(s => {
          if (seen.has(s.user_id)) return false;
          seen.add(s.user_id);
          return true;
        })
        .slice(0, 4)
        .map(s => ({
          user: { id: s.user_id, name: s.user_name, photo: s.user_avatar, score: s.user_score },
          minutesLeft: Math.max(1, Math.floor((new Date(s.expires_at).getTime() - Date.now()) / 60000)),
        }));
    }
    return MOCK_USERS.slice(0, 4).map((u, i) => ({
      user: u,
      minutesLeft: [5, 2, 12, 8][i],
    }));
  }, [realStories]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshFeed();
    } catch {}
    finally { setRefreshing(false); }
  }, [refreshFeed]);

  const handleCardPress = useCallback(
    (storyId: string) => {
      router.push(`/card-detail?storyId=${storyId}`);
    },
    [router],
  );

  const renderStoryCard = useCallback(({ item, index }: { item: typeof MOCK_STORIES[0]; index: number }) => (
    <View style={styles.feedCardWrapper}>
      <StoryCard
        story={item}
        index={index}
        onPress={() => handleCardPress(item.id)}
      />
    </View>
  ), [handleCardPress]);

  const ListHeader = useMemo(() => (
    <>
      {/* Spacer for GlassNavbar */}
      <View style={{ height: GLASS_NAVBAR_HEIGHT + 12 }} />

      {/* Search Bar */}
      <MotiView
        from={{ opacity: 0, translateY: -10 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'spring', delay: 80, damping: 18, stiffness: 140 }}
        style={styles.searchWrapper}
      >
        <View style={styles.searchRow}>
          <ReAnimated.View style={[styles.searchBar, searchBorderStyle]}>
            <Ionicons name="search" size={18} color={searchFocused ? Brand.primaryLight : 'rgba(255,255,255,0.4)'} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search activities"
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={searchText}
              onChangeText={setSearchText}
              onFocus={handleSearchFocus}
              onBlur={handleSearchBlur}
              returnKeyType="search"
              accessibilityLabel="Search stories"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={() => setSearchText('')} activeOpacity={0.7}>
                <Ionicons name="close-circle" size={16} color="rgba(255,255,255,0.35)" />
              </TouchableOpacity>
            )}
          </ReAnimated.View>
          <TouchableOpacity
            style={styles.filterBtn}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Filter options"
            onPress={() => showToast('Filters coming soon', 'done')}
          >
            <Ionicons name="options-outline" size={20} color="rgba(255,255,255,0.5)" />
          </TouchableOpacity>
        </View>
      </MotiView>

      {/* Category Chips — staggered entrance */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipScrollContent}
        style={styles.chipScroll}
      >
        {allFilters.map((filter, i) => {
          const isActive = selectedFilter === filter.id;
          return (
            <MotiView
              key={filter.id}
              from={{ opacity: 0, scale: 0.8, translateY: 8 }}
              animate={{ opacity: 1, scale: 1, translateY: 0 }}
              transition={{
                type: 'spring',
                delay: 120 + i * 45,
                damping: 14,
                stiffness: 160,
              }}
            >
              <ChipButton
                filter={filter}
                isActive={isActive}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                  setSelectedFilter(filter.id);
                }}
              />
            </MotiView>
          );
        })}
      </ScrollView>

      {/* Live Now Section */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          {/* Accent line */}
          <LinearGradient
            colors={Brand.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.sectionAccentLine}
          />
          <CharacterReveal
            text="Live Now"
            style={styles.sectionTitle}
            delay={200}
            stagger={28}
          />
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={() => showToast('Showing all live users', 'done')}>
          <Text style={styles.seeAllText}>See all</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.liveScrollContent}
        style={styles.liveScroll}
      >
        {liveNowUsers.map(({ user, minutesLeft }, i) => (
          <LiveBubble key={user.id} user={user} minutesLeft={minutesLeft} index={i} />
        ))}
      </ScrollView>

      {/* Nearby Section Header */}
      <MotiView
        from={{ opacity: 0, translateX: -12 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={{ type: 'spring', delay: 350, damping: 18, stiffness: 140 }}
        style={styles.nearbySectionHeader}
      >
        <View style={styles.sectionTitleRow}>
          <LinearGradient
            colors={[Brand.accent, Brand.accentLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.sectionAccentLine}
          />
          <Text style={styles.sectionTitle}>Nearby</Text>
        </View>
        <View style={styles.nearbyMeta}>
          <Ionicons name="location" size={12} color={Brand.accent} />
          <Text style={styles.nearbyMetaText}>
            {filteredStories.length} {filteredStories.length === 1 ? 'activity' : 'activities'}
          </Text>
        </View>
      </MotiView>

      {/* Skeleton loading state */}
      {feedLoading && (
        <View style={styles.skeletonWrapper}>
          {[0, 1].map((i) => (
            <View key={i} style={[styles.feedCardWrapper, { paddingTop: 4 }]}>
              <SkeletonCard />
            </View>
          ))}
        </View>
      )}
    </>
  ), [searchText, searchFocused, selectedFilter, allFilters, liveNowUsers, feedLoading, filteredStories.length]);

  const ListEmpty = useCallback(() => (
    !feedLoading ? (
      <MotiView
        from={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: 'spring', damping: 16, stiffness: 120, delay: 100 }}
        style={styles.emptyState}
      >
        <LottieView
          source={Animations.emptySearch}
          autoPlay
          loop
          style={{ width: 180, height: 180 }}
        />
        <Text style={styles.emptyTitle}>No activities found</Text>
        <Text style={styles.emptySubtitle}>
          Try a different filter or check back later
        </Text>
      </MotiView>
    ) : null
  ), [feedLoading]);

  return (
    <View style={styles.container}>
      {/* ── Branded background image ── */}
      <Image
        source={require('@/assets/images/bg-branded.jpeg')}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        pointerEvents="none"
      />
      {/* Dark overlay for readability */}
      <LinearGradient
        colors={['rgba(42,21,32,0.85)', 'rgba(42,21,32,0.8)', 'rgba(42,21,32,0.9)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Main scrollable feed */}
      <ReAnimated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.flashListContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Brand.primary}
            colors={[Brand.primary]}
            progressViewOffset={GLASS_NAVBAR_HEIGHT}
          />
        }
      >
        {ListHeader}
        {!feedLoading && filteredStories.length === 0 && <ListEmpty />}
        {filteredStories.map((item, index) => (
          <View key={item.id} style={styles.feedCardWrapper}>
            <StoryCard
              story={item}
              index={index}
              onPress={() => handleCardPress(item.id)}
            />
          </View>
        ))}
      </ReAnimated.ScrollView>

      {/* ── Glass Navbar (scroll-aware) ── */}
      <GlassNavbar scrollY={scrollY} dark>
        <View style={styles.navbarContent}>
          <View style={styles.navbarTitleGroup}>
            <Text style={styles.navbarTitle}>Discover</Text>
            <Text style={styles.navbarSubtitle}>What's happening nearby</Text>
          </View>
          <TouchableOpacity
            style={styles.notifCircle}
            activeOpacity={0.6}
            onPress={() => showToast('Notifications coming soon', 'done')}
          >
            <Ionicons name="notifications-outline" size={20} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
        </View>
      </GlassNavbar>

      {/* Bottom fade above tab bar */}
      <LinearGradient
        colors={['transparent', 'rgba(42,21,32,0.85)', '#2A1520']}
        style={styles.bottomFade}
        pointerEvents="none"
      />
    </View>
  );
}

// ─── Chip Button (separated for scale animation) ───
function ChipButton({
  filter,
  isActive,
  onPress,
}: {
  filter: { id: string; label: string; icon?: string };
  isActive: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    shadowOpacity: isActive
      ? interpolate(scale.value, [0.9, 1], [0.5, 0.35], Extrapolation.CLAMP)
      : 0,
  }));

  const onPressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 200 });
  };
  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 12, stiffness: 180 });
  };

  const categoryColor = filter.id !== 'all' ? (CATEGORY_COLORS[filter.id] || Brand.primary) : Brand.primary;

  return (
    <ReAnimated.View
      style={[
        pressStyle,
        isActive && {
          shadowColor: Brand.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowRadius: 10,
          elevation: 6,
        },
      ]}
    >
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Filter by ${filter.label}`}
      >
        {isActive ? (
          <LinearGradient
            colors={Brand.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[styles.chip, styles.chipActive]}
          >
            {filter.id !== 'all' && (
              <View style={styles.chipIconWrap}>
                <CategoryIcon category={filter.id} size={14} color="#FFFFFF" />
              </View>
            )}
            <Text style={[styles.chipText, styles.chipTextActive]}>
              {filter.label}
            </Text>
          </LinearGradient>
        ) : (
          <View style={styles.chip}>
            {filter.id !== 'all' && (
              <View style={styles.chipIconWrap}>
                <CategoryIcon category={filter.id} size={14} color="rgba(255,255,255,0.4)" />
              </View>
            )}
            <Text style={styles.chipText}>{filter.label}</Text>
          </View>
        )}
      </Pressable>
    </ReAnimated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2A1520',
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 10,
  },
  flashListContent: {
    paddingBottom: 140,
  },

  // ── Glass Navbar ──
  navbarContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navbarTitleGroup: {
    flex: 1,
    gap: 1,
  },
  navbarTitle: {
    fontSize: 18,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  navbarSubtitle: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.1,
  },
  notifCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  // ── Search ──
  searchWrapper: {
    paddingHorizontal: Spacing.screen,
    paddingTop: 4,
    paddingBottom: 4,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 16,
    height: 52,
    gap: 10,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: Font.medium,
    color: '#FFFFFF',
  },
  filterBtn: {
    width: 52,
    height: 52,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },

  // ── Chips ──
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chipScrollContent: {
    paddingHorizontal: Spacing.screen,
    gap: 10,
    paddingVertical: 14,
  },
  chip: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chipActive: {
    borderWidth: 0,
    paddingHorizontal: 18,
  },
  chipIconWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.5)',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },

  // ── Section Headers ──
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    marginTop: 8,
    marginBottom: 14,
  },
  nearbySectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    marginTop: 24,
    marginBottom: 8,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionAccentLine: {
    width: 3,
    height: 22,
    borderRadius: 2,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: Brand.accent,
  },
  nearbyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(244,201,93,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(244,201,93,0.2)',
  },
  nearbyMetaText: {
    fontSize: 12,
    fontFamily: Font.semibold,
    color: Brand.accent,
  },

  // ── Live Now Section ──
  liveScroll: {
    flexGrow: 0,
  },
  liveScrollContent: {
    paddingHorizontal: Spacing.screen,
    gap: 22,
    paddingBottom: 8,
  },

  // ── Live Bubble ──
  liveBubble: {
    alignItems: 'center',
    gap: 6,
    width: 82,
    paddingTop: 4,
    paddingBottom: 4,
  },
  liveBubbleAvatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: Brand.primaryLight + '18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBubbleInitial: {
    fontSize: 22,
    fontFamily: Font.bold,
    color: Brand.primary,
  },
  liveBubbleBadge: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    backgroundColor: Brand.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    minWidth: 54,
    alignItems: 'center',
    zIndex: 2,
  },
  liveBubbleBadgeText: {
    fontSize: 9,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  liveBubbleName: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
    textAlign: 'center',
  },

  // ── Skeleton ──
  skeletonWrapper: {
    marginTop: 4,
  },

  // ── Feed ──
  feedCardWrapper: {
    paddingHorizontal: Spacing.screen,
    paddingTop: 4,
  },

  // ── Card ──
  cardWrapper: {
    marginBottom: 24,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardAccentLine: {
    height: 3,
    width: '100%',
  },
  cardImageContainer: {
    height: 200,
    width: '100%',
    position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImageOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  distanceBadge: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  distanceBadgeText: {
    fontSize: 12,
    fontFamily: Font.semibold,
    color: '#FFFFFF',
  },
  favoriteBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  // ── Card Content ──
  cardContent: {
    padding: 22,
    gap: 12,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  userRole: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: Font.displaySemiBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  cardDescription: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.5)',
    lineHeight: 22,
  },

  // ── Info Chips ──
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    gap: 5,
  },
  infoChipText: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.5)',
  },
  infoChipHighlight: {
    backgroundColor: Brand.primary + '30',
  },
  infoChipHighlightText: {
    fontSize: 11,
    fontFamily: Font.extrabold,
    color: Brand.primaryLight,
  },

  // ── Empty ──
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
});

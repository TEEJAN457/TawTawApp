import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  Animated,
  Pressable,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { FlashList } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import LottieView from 'lottie-react-native';
import { Brand, Shadows, Font, BorderRadius, Spacing, Springs } from '../../constants/theme';
import { showToast } from '../../components/ui/Toast';
import { getDecayFromString, getDecayFromTimestamp } from '../../utils/decay';
import { MOCK_STORIES, MOCK_USERS } from '../../constants/mockData';
import { CATEGORIES } from '../../constants/categories';
import { useDiscoverFeed, useLocation } from '../../hooks/useSupabase';
import { FeedStory } from '../../services/feed';
import BrandAvatar from '../../components/ui/BrandAvatar';
import BrandButton from '../../components/ui/BrandButton';
import BrandIcon from '../../components/ui/BrandIcon';
import { CategoryIcon } from '../../components/icons/CategoryIcons';
import { Animations } from '../../components/ui/LottieAnimations';
import { BlurhashImage } from '../../components/ui/BlurhashImage';
import { LiquidGlassCard } from '../../components/ui/LiquidGlassView';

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

// ─── Live Now Bubble ───
function LiveBubble({ user, minutesLeft }: { user: any; minutesLeft: number }) {
  const router = useRouter();
  return (
    <TouchableOpacity
      style={styles.liveBubble}
      activeOpacity={0.8}
      onPress={() => router.push(`/user-profile?userId=${user.id}`)}
    >
      <View style={styles.liveBubbleRing}>
        <LinearGradient
          colors={Brand.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.liveBubbleGradientRing}
        >
          <View style={styles.liveBubbleInner}>
            <View style={styles.liveBubbleAvatar}>
              <Text style={styles.liveBubbleInitial}>
                {user.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
        </LinearGradient>
        <View style={styles.liveBubbleBadge}>
          <Text style={styles.liveBubbleBadgeText}>{minutesLeft} min left</Text>
        </View>
      </View>
      <Text style={styles.liveBubbleName} numberOfLines={1}>{user.name}</Text>
    </TouchableOpacity>
  );
}

// ─── Story Card (with hero image) ───
interface StoryCardProps {
  story: any;
  index: number;
  onPress: () => void;
  onRequestAccess?: () => void;
}

function StoryCard({ story, index, onPress, onRequestAccess }: StoryCardProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [liked, setLiked] = useState(false);

  const color = CATEGORY_COLORS[story.category] || Brand.primary;
  const imageUri = story.media_url || CARD_IMAGES[story.category] || CARD_IMAGES.hangout;

  // Story decay — visual aging
  const decay = story.expires_at
    ? getDecayFromTimestamp(story.expires_at, story.created_at)
    : getDecayFromString(story.expiresIn || '24h left');

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        delay: index * 80,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        delay: index * 80,
        tension: 50,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.975,
      ...Springs.button,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      ...Springs.button,
      useNativeDriver: true,
    }).start();
  };

  const toggleLike = () => {
    setLiked(!liked);
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Animated.View
      style={[
        styles.cardWrapper,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      <Pressable onPressIn={onPressIn} onPressOut={onPressOut} onPress={onPress}>
        <LiquidGlassCard style={styles.card}>
          {/* Hero Image with blurhash loading */}
          <View style={styles.cardImageContainer}>
            <BlurhashImage
              uri={imageUri}
              category={story.category}
              style={styles.cardImage}
              containerStyle={{ width: '100%', height: '100%' }}
            />
            {/* Gradient overlay for readability */}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.15)']}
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
            </View>

            {/* Title & Description */}
            <Text style={styles.cardTitle}>{story.title}</Text>
            <Text style={styles.cardDescription} numberOfLines={2}>
              {story.description}
            </Text>

            {/* Info Chips */}
            <View style={styles.infoRow}>
              <View style={styles.infoChip}>
                <Ionicons name="time-outline" size={13} color="rgba(46,42,42,0.4)" />
                <Text style={styles.infoChipText}>{story.expiresIn}</Text>
              </View>
              <View style={styles.infoChip}>
                <Ionicons name="people-outline" size={13} color="rgba(46,42,42,0.4)" />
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
    </Animated.View>
  );
}

export default function DiscoverScreen() {
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');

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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerTitle}>Discover</Text>
            <Text style={styles.headerSubtitle}>What's happening nearby</Text>
          </View>
          <TouchableOpacity style={styles.notifBtn} activeOpacity={0.6} onPress={() => showToast('Notifications coming soon', 'done')}>
            <View style={styles.notifCircle}>
              <Ionicons name="notifications-outline" size={20} color="rgba(46,42,42,0.7)" />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color="rgba(46,42,42,0.4)" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search activities"
              placeholderTextColor="rgba(46,42,42,0.3)"
              value={searchText}
              onChangeText={setSearchText}
              returnKeyType="search"
              accessibilityLabel="Search stories"
            />
          </View>
          <TouchableOpacity style={styles.filterBtn} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel="Filter options" onPress={() => showToast('Filters coming soon', 'done')}>
            <Ionicons name="options-outline" size={20} color="rgba(46,42,42,0.5)" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipScrollContent}
        style={styles.chipScroll}
      >
        {allFilters.map((filter) => {
          const isActive = selectedFilter === filter.id;
          return (
            <TouchableOpacity
              key={filter.id}
              activeOpacity={0.7}
              onPress={() => {
                if (Platform.OS !== 'web') {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                setSelectedFilter(filter.id);
              }}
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
                  <Text style={[styles.chipText, styles.chipTextActive]}>
                    {filter.label}
                  </Text>
                </LinearGradient>
              ) : (
                <View style={styles.chip}>
                  <Text style={styles.chipText}>{filter.label}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Live Now Section */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Live Now</Text>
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
        {liveNowUsers.map(({ user, minutesLeft }) => (
          <LiveBubble key={user.id} user={user} minutesLeft={minutesLeft} />
        ))}
      </ScrollView>
    </>
  ), [searchText, selectedFilter, allFilters, liveNowUsers]);

  const ListEmpty = useCallback(() => (
    <View style={styles.emptyState}>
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
    </View>
  ), []);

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
        colors={['rgba(255,248,244,0.55)', 'rgba(247,239,234,0.5)', 'rgba(255,248,244,0.6)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      <FlashList
        data={filteredStories}
        renderItem={renderStoryCard}

        keyExtractor={(item) => item.id}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.flashListContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Brand.primary} colors={[Brand.primary]} />
        }
      />

      {/* Bottom fade above tab bar */}
      <LinearGradient
        colors={['transparent', 'rgba(255,248,244,0.85)', '#FFF8F4']}
        style={styles.bottomFade}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8F4',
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
    paddingBottom: 120,
  },

  // ── Header ──
  header: {
    paddingTop: STATUS_H,
    paddingHorizontal: Spacing.screen,
    paddingBottom: 4,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: 32,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.5)',
    marginTop: 4,
  },
  notifBtn: {
    position: 'relative',
  },
  notifCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(46,42,42,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.1)',
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Brand.primary,
    borderWidth: 2,
    borderColor: '#FFF8F4',
  },

  // ── Search ──
  searchWrapper: {
    paddingHorizontal: Spacing.screen,
    paddingTop: 16,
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
    backgroundColor: 'rgba(46,42,42,0.06)',
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 16,
    height: 52,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: Font.medium,
    color: '#2E2A2A',
  },
  filterBtn: {
    width: 52,
    height: 52,
    backgroundColor: 'rgba(46,42,42,0.06)',
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },

  // ── Chips ──
  chipScroll: {
    flexGrow: 0,
    flexShrink: 0,
  },
  chipScrollContent: {
    paddingHorizontal: Spacing.screen,
    gap: 10,
    paddingVertical: 12,
  },
  chip: {
    height: 38,
    paddingHorizontal: 22,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(46,42,42,0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.05)',
  },
  chipActive: {
    borderWidth: 0,
  },
  chipText: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: 'rgba(46,42,42,0.5)',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },

  // ── Live Now Section ──
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    marginTop: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: Font.displayBold,
    color: '#2E2A2A',
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: Brand.accent,
  },
  liveScroll: {
    flexGrow: 0,
  },
  liveScrollContent: {
    paddingHorizontal: Spacing.screen,
    gap: 18,
  },
  liveCarouselContainer: {
    height: 110,
    alignItems: 'center',
  },

  // ── Live Bubble ──
  liveBubble: {
    alignItems: 'center',
    gap: 8,
    width: 76,
  },
  liveBubbleRing: {
    position: 'relative',
  },
  liveBubbleGradientRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBubbleInner: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFF8F4',
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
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
    bottom: -4,
    alignSelf: 'center',
    backgroundColor: Brand.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    minWidth: 54,
    alignItems: 'center',
  },
  liveBubbleBadgeText: {
    fontSize: 9,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  liveBubbleName: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.7)',
    marginTop: 2,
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
    backgroundColor: 'rgba(46,42,42,0.05)',
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.06)',
  },
  cardImageContainer: {
    height: 200,
    width: '100%',
    position: 'relative',
    backgroundColor: 'rgba(46,42,42,0.03)',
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
    color: '#2E2A2A',
  },
  userRole: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(46,42,42,0.4)',
    marginTop: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: Font.displaySemiBold,
    color: '#2E2A2A',
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  cardDescription: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.5)',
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
    backgroundColor: 'rgba(46,42,42,0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    gap: 5,
  },
  infoChipText: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: 'rgba(46,42,42,0.5)',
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
    color: '#2E2A2A',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(46,42,42,0.4)',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
});

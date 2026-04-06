import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Platform,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Heart, MessageCircle, Share2, Eye, MapPin, Navigation } from 'lucide-react-native';
// import { useVideoPlayer, VideoView } from 'expo-video';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { MotiView } from 'moti';
import { BurningTimerInline } from '../../components/ui/BurningTimer';
import { KarmaBadgeRow } from '../../components/ui/KarmaBadges';

// Mock badges per user
const USER_BADGES: Record<string, string[]> = {
  '1': ['trusted_driver', 'five_star', 'streak_7'],
  '2': ['social_butterfly', 'verified', 'good_host'],
  '3': ['night_owl', 'first_story', 'five_star'],
  '4': ['early_bird', 'verified', 'social_butterfly'],
  '5': ['good_host', 'streak_7', 'trusted_driver'],
  '6': ['verified', 'five_star', 'early_bird'],
  '7': ['night_owl', 'social_butterfly', 'streak_7'],
};
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  withSpring,
  interpolate,
  interpolateColor,
  Extrapolation,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Storage } from '../../utils/storage';
import { Brand, Shadows, Font, BorderRadius, Spacing, Springs } from '../../constants/theme';
import { MOCK_STORIES, MOCK_USERS } from '../../constants/mockData';
import { getInterestCategories } from '../../constants/interests';
import { useSmartFeed, useLocation } from '../../hooks/useSupabase';
import { FeedStory } from '../../services/feed';
import { Soul } from '../../services/soul';
import BrandLogo from '../../components/icons/BrandLogo';
import BrandAvatar from '../../components/ui/BrandAvatar';
import { CategoryIcon } from '../../components/icons/CategoryIcons';
import { showToast } from '../../components/ui/Toast';
import ReminderBanners from '../../components/ui/ReminderBanner';
import { getDecayFromString, getDecayFromTimestamp, getUrgencyColor } from '../../utils/decay';
import { BlurhashImage } from '../../components/ui/BlurhashImage';
import { LiveTicker } from '../../components/ui/MarqueeText';
import TiltCard from '../../components/ui/TiltCard';
import CharacterReveal from '../../components/ui/CharacterReveal';
import AnimatedCounter from '../../components/ui/AnimatedCounter';
import GlassNavbar, { GLASS_NAVBAR_HEIGHT } from '../../components/ui/GlassNavbar';
import { LiquidGlassCard } from '../../components/ui/LiquidGlassView';

const { width: SW } = Dimensions.get('window');
const STATUS_H = Platform.OS === 'ios' ? 54 : 38;
const CARD_W = SW * 0.62;
const SWIPE_THRESHOLD = SW * 0.08;

const CAT_COLORS: Record<string, string> = {
  hangout: Brand.hangout,
  ride: Brand.ride,
  tickets: Brand.tickets,
  event: Brand.event,
  service: Brand.service,
  activity: Brand.activity,
};

const CARD_IMAGES: Record<string, string> = {
  hangout: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&h=400&fit=crop',
  ride: 'https://images.unsplash.com/photo-1518655048521-f130df041f66?w=600&h=400&fit=crop',
  tickets: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&h=400&fit=crop',
  event: 'https://images.unsplash.com/photo-1506157786151-b8491531f063?w=600&h=400&fit=crop',
  service: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=600&h=400&fit=crop',
  activity: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600&h=400&fit=crop',
};

const STORY_ENGAGEMENT = [
  { likes: 47, comments: 12, shares: 5, views: 210, feed: [
    { user: 'Sara', action: 'liked this', time: '2m ago' },
    { user: 'Khalil', action: 'commented: "Count me in!"', time: '5m ago' },
    { user: 'Nour', action: 'shared this story', time: '8m ago' },
  ]},
  { likes: 23, comments: 8, shares: 3, views: 145, feed: [
    { user: 'Ahmed', action: 'liked this', time: '1m ago' },
    { user: 'Amira', action: 'commented: "Love this spot!"', time: '4m ago' },
    { user: 'Youssef', action: 'liked this', time: '12m ago' },
  ]},
  { likes: 85, comments: 24, shares: 11, views: 520, feed: [
    { user: 'Amira', action: 'liked this', time: '3m ago' },
    { user: 'Sara', action: 'commented: "Amazing shots!"', time: '6m ago' },
    { user: 'Ahmed', action: 'sent a request', time: '15m ago' },
  ]},
  { likes: 34, comments: 6, shares: 2, views: 98, feed: [
    { user: 'Nour', action: 'liked this', time: '7m ago' },
    { user: 'Khalil', action: 'commented: "Great price!"', time: '10m ago' },
    { user: 'Youssef', action: 'liked this', time: '20m ago' },
  ]},
  { likes: 112, comments: 31, shares: 18, views: 890, feed: [
    { user: 'Sara', action: 'liked this', time: '1m ago' },
    { user: 'Ahmed', action: 'commented: "See you there!"', time: '3m ago' },
    { user: 'Amira', action: 'shared this story', time: '9m ago' },
  ]},
];

const FEATURED_STORIES = MOCK_STORIES.slice(0, 5).map((story, i) => ({
  ...story,
  user: MOCK_USERS.find(u => u.id === story.userId) || MOCK_USERS[0],
  image: CARD_IMAGES[story.category] || CARD_IMAGES.hangout,
  engagement: STORY_ENGAGEMENT[i % STORY_ENGAGEMENT.length],
}));

const ARC_USERS = MOCK_USERS.slice(0, 7);
const ARC_COUNT = ARC_USERS.length;
const TOTAL_CARDS = FEATURED_STORIES.length;

const HOT_ACTIVITIES = MOCK_STORIES.filter(s =>
  ['event', 'hangout', 'activity'].includes(s.category)
).slice(0, 4).map((s, i) => ({
  ...s,
  joinCount: [23, 14, 31, 18][i],
}));

function NearbyVideo() {
  return (
    <View style={st.nearbyVideoWrap}>
      <Image
        source={require('../../assets/images/logotawtaw.png')}
        style={{ width: '100%', height: '100%' }}
        contentFit="contain"
      />
    </View>
  );
}

// ─── Reanimated Arc Avatar (UI thread) ───
const ARC_SPRING = { damping: 20, stiffness: 200, mass: 0.5 };

function ArcAvatar({
  user,
  index,
  activeArcIndex,
  arcDragX,
  onPress,
}: {
  user: typeof MOCK_USERS[0];
  index: number;
  activeArcIndex: ReAnimated.SharedValue<number>;
  arcDragX: ReAnimated.SharedValue<number>;
  onPress: () => void;
}) {
  const color = Object.values(CAT_COLORS)[index % 6];
  const [isCenter, setIsCenter] = useState(index === 3);

  const avatarStyle = useAnimatedStyle(() => {
    const dragOffset = arcDragX.value / (-SW * 0.45);
    // Wrap position so it loops: always in range [-half, +half]
    let pos = index - activeArcIndex.value + dragOffset;
    // Normalize to [-ARC_COUNT/2, ARC_COUNT/2]
    pos = ((pos % ARC_COUNT) + ARC_COUNT + ARC_COUNT / 2) % ARC_COUNT - ARC_COUNT / 2;
    const abs = Math.abs(pos);

    // 3 on each side + 1 center — even spacing, breathing room
    const GAP = 72;
    const tx = interpolate(pos, [-4, -3, -2, -1, 0, 1, 2, 3, 4],
      [-GAP * 4, -GAP * 3, -GAP * 2, -GAP, 0, GAP, GAP * 2, GAP * 3, GAP * 4], Extrapolation.CLAMP);
    const ty = interpolate(abs, [0, 1, 2, 3, 4], [-8, 10, 22, 28, 30], Extrapolation.CLAMP);
    const sc = interpolate(abs, [0, 1, 2, 3, 4], [1.18, 0.88, 0.76, 0.65, 0.55], Extrapolation.CLAMP);
    const op = interpolate(abs, [0, 1, 2, 3, 4], [1, 0.8, 0.55, 0.3, 0], Extrapolation.CLAMP);

    // Check centered state for JS-side badge rendering
    const nowCenter = abs < 0.5;
    if (nowCenter !== isCenter) {
      runOnJS(setIsCenter)(nowCenter);
    }

    return {
      transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
      opacity: op,
    };
  });

  // Glow shadow behind centered avatar
  const glowStyle = useAnimatedStyle(() => {
    const dragOffset = arcDragX.value / (-SW * 0.45);
    let pos = index - activeArcIndex.value + dragOffset;
    pos = ((pos % ARC_COUNT) + ARC_COUNT + ARC_COUNT / 2) % ARC_COUNT - ARC_COUNT / 2;
    const abs = Math.abs(pos);
    const glowOpacity = interpolate(abs, [0, 0.5, 1], [0.15, 0.05, 0], Extrapolation.CLAMP);
    const glowScale = interpolate(abs, [0, 0.5, 1], [1, 0.8, 0.5], Extrapolation.CLAMP);
    return {
      opacity: glowOpacity,
      transform: [{ scale: glowScale }],
    };
  });

  return (
    <ReAnimated.View style={[st.arcItem, avatarStyle]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
        {/* Glow behind centered avatar */}
        <ReAnimated.View style={[st.arcGlow, glowStyle]} />
        <LinearGradient
          colors={isCenter ? Brand.gradient : [color + '80', color + '40']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={st.arcRing}
        >
          <View style={st.arcInner}>
            <BrandAvatar name={user.name} size={56} showRing={false} />
          </View>
        </LinearGradient>
        <Text style={[st.arcName, isCenter && st.arcNameCenter]} numberOfLines={1}>
          {user.name}
        </Text>
        {isCenter && (
          <MotiView
            from={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 14 }}
          >
            <View style={st.arcLiveBadge}>
              <View style={st.arcLiveDot} />
              <Text style={st.arcLiveText}>Live</Text>
            </View>
          </MotiView>
        )}
      </TouchableOpacity>
    </ReAnimated.View>
  );
}

// ─── Reanimated Featured Card (UI thread) ───
const SPRING_CONFIG = { damping: 22, stiffness: 260, mass: 0.6 };

function FeaturedCard({
  story,
  index,
  activeIndex,
  dragX,
  onPress,
  onUserPress,
}: {
  story: any;
  index: number;
  activeIndex: ReAnimated.SharedValue<number>;
  dragX: ReAnimated.SharedValue<number>;
  onPress: () => void;
  onUserPress: () => void;
}) {
  const color = CAT_COLORS[story.category] || Brand.primary;
  const pressed = useSharedValue(1);
  // 0 = center, 1 = adjacent, 2 = far
  const [depth, setDepth] = useState(index === 0 ? 0 : index === 1 ? 1 : 2);

  // Story decay — visual aging
  const decay = story.expires_at
    ? getDecayFromTimestamp(story.expires_at, story.created_at)
    : getDecayFromString(story.expiresIn || '24h left');

  const cardStyle = useAnimatedStyle(() => {
    // position relative to active card + drag influence, with wrapping
    let pos = index - activeIndex.value + dragX.value / (-SW * 0.5);
    pos = ((pos % TOTAL_CARDS) + TOTAL_CARDS + TOTAL_CARDS / 2) % TOTAL_CARDS - TOTAL_CARDS / 2;
    const abs = Math.abs(pos);

    // Track depth for shadow styling on JS thread
    const newDepth = abs < 0.5 ? 0 : abs < 1.5 ? 1 : 2;
    if (newDepth !== depth) {
      runOnJS(setDepth)(newDepth);
    }

    // Arc rotation from bottom pivot — cards fan out like a hand of cards
    const rot = interpolate(pos, [-3, -2, -1, 0, 1, 2, 3],
      [-18, -12, -6, 0, 6, 12, 18], Extrapolation.CLAMP);

    // Horizontal spread driven by rotation arc
    const tx = interpolate(pos, [-3, -2, -1, 0, 1, 2, 3],
      [-SW * 0.72, -SW * 0.48, -SW * 0.22, 0, SW * 0.22, SW * 0.48, SW * 0.72],
      Extrapolation.CLAMP);

    // Cards rise up as they move away — arc curve upward
    const ty = interpolate(abs, [0, 1, 2, 3], [0, -12, -6, 8], Extrapolation.CLAMP);

    const sc = interpolate(abs, [0, 1, 2, 3], [1, 0.88, 0.78, 0.68], Extrapolation.CLAMP) * pressed.value;
    const op = interpolate(abs, [0, 1, 2, 3], [1, 0.8, 0.45, 0], Extrapolation.CLAMP);
    const zi = interpolate(abs, [0, 1, 2, 3], [10, 8, 6, 4], Extrapolation.CLAMP);

    return {
      transform: [
        { translateX: tx },
        { translateY: ty },
        { rotate: `${rot}deg` },
        { scale: sc },
      ],
      opacity: op,
      zIndex: Math.round(zi),
    };
  });

  const shadowStyle = depth === 0 ? st.cardShadowCenter
    : depth === 1 ? st.cardShadowSide
    : st.cardShadowFar;

  const tapGesture = Gesture.Tap().onEnd(() => {
    const abs = Math.abs(index - activeIndex.value);
    if (abs < 0.5) runOnJS(onPress)();
  });

  const pressGesture = Gesture.LongPress()
    .minDuration(0)
    .onStart(() => {
      const abs = Math.abs(index - activeIndex.value);
      if (abs < 0.5) pressed.value = withSpring(0.96, { damping: 15, stiffness: 200 });
    })
    .onEnd(() => {
      pressed.value = withSpring(1, { damping: 12, stiffness: 180 });
    })
    .onFinalize(() => {
      pressed.value = withSpring(1, { damping: 12, stiffness: 180 });
    });

  const composed = Gesture.Simultaneous(tapGesture, pressGesture);

  return (
    <ReAnimated.View style={[st.featuredCardWrap, shadowStyle, cardStyle]}>
      <GestureDetector gesture={composed}>
        <LiquidGlassCard style={st.featuredCard}>
          {/* Accent top line — dims with decay */}
          <LinearGradient
            colors={[color, Brand.pink, Brand.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[st.cardAccentLine, { opacity: decay.glow }]}
            pointerEvents="none"
          />
          {/* Hero image with blurhash placeholder */}
          <View style={st.cardImageWrap}>
            <BlurhashImage
              uri={story.image}
              category={story.category}
              style={st.cardImage}
              containerStyle={{ width: '100%', height: '100%' }}
            />
            <LinearGradient
              colors={['rgba(0,0,0,0.1)', 'transparent', 'rgba(17,17,17,0.3)', '#111111']}
              locations={[0, 0.2, 0.7, 1]}
              style={st.cardImageGradient}
              pointerEvents="none"
            />
            <View style={[st.catPill, { backgroundColor: color }]}>
              <CategoryIcon category={story.category} size={12} color="#FFF" />
              <Text style={st.catPillText}>
                {story.category.charAt(0).toUpperCase() + story.category.slice(1)}
              </Text>
            </View>
            <View style={st.distPill}>
              <Ionicons name="location" size={10} color="#FFF" />
              <Text style={st.distText}>{story.distance}</Text>
            </View>
          </View>

          {/* Content */}
          <View style={st.cardBody}>
            <Text style={st.cardTitle} numberOfLines={2}>{story.title}</Text>
            <Text style={st.cardDesc} numberOfLines={2}>{story.description}</Text>

            <View style={st.cardInfoRow}>
              <BurningTimerInline expiresIn={story.expiresIn} category={story.category} />
              <View style={[st.infoPill, { backgroundColor: Brand.success + '18' }]}>
                <Text style={[st.infoPillText, { color: Brand.success }]}>
                  {story.price === 0 ? 'Free' : `${story.price} TND`}
                </Text>
              </View>
              <View style={[st.infoPill, { backgroundColor: Brand.pink + '18' }]}>
                <Ionicons name="people-outline" size={11} color={Brand.pink} />
                <Text style={[st.infoPillText, { color: Brand.pink }]}>{story.seats}</Text>
              </View>
            </View>

            <TouchableOpacity style={st.cardUserRow} onPress={onUserPress} activeOpacity={0.7}>
              <BrandAvatar name={story.userName} size={28} showRing={false} karmaScore={story.karmaScore} />
              <Text style={st.cardUserName}>{story.userName}</Text>
              <KarmaBadgeRow badges={USER_BADGES[story.userId] || ['first_story']} size="sm" maxShow={3} />
              <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.35)" />
            </TouchableOpacity>
          </View>
        </LiquidGlassCard>
      </GestureDetector>
    </ReAnimated.View>
  );
}

// ─── Reanimated Dot (UI thread) ───
function CarouselDot({ index, activeIndex }: { index: number; activeIndex: ReAnimated.SharedValue<number> }) {
  const dotStyle = useAnimatedStyle(() => {
    // Wrap the active index to get the real position
    const realActive = ((activeIndex.value % TOTAL_CARDS) + TOTAL_CARDS) % TOTAL_CARDS;
    // Calculate shortest distance with wrapping
    let diff = Math.abs(realActive - index);
    if (diff > TOTAL_CARDS / 2) diff = TOTAL_CARDS - diff;
    const isActive = interpolate(diff, [0, 1], [1, 0], Extrapolation.CLAMP);
    return {
      width: interpolate(isActive, [0, 1], [6, 22]),
      backgroundColor: interpolateColor(isActive, [0, 1], ['rgba(255,255,255,0.15)', Brand.pink]),
    };
  });

  return <ReAnimated.View style={[st.dot, dotStyle]} />;
}

// ─── Main Screen ───
// Scored stories based on user interests — called once after interests load
function scoredStories(interestCategories: string[]) {
  const scored = MOCK_STORIES.map((story, i) => {
    const user = MOCK_USERS.find(u => u.id === story.userId) || MOCK_USERS[0];
    const interestBoost = interestCategories.includes(story.category) ? 2 : 0;
    // Gravity: karma pulls stories up (0-5 karma → 0-1.5 boost)
    const karmaGravity = Math.min(1.5, (user.score || 0) * 0.3);
    return {
      ...story,
      user,
      image: CARD_IMAGES[story.category] || CARD_IMAGES.hangout,
      engagement: STORY_ENGAGEMENT[i % STORY_ENGAGEMENT.length],
      score: interestBoost + karmaGravity,
      karmaScore: user.score || 0,
    };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 5);
}

export default function HomeScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [interestCats, setInterestCats] = useState<string[]>([]);
  const navScrollY = useSharedValue(0);
  const navScrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { navScrollY.value = e.contentOffset.y; },
  });
  const cardIndexRef = useRef(0);
  const arcCenterRef = useRef(3);

  // Load user interests from storage
  const userInterestIds = React.useMemo(() => {
    return Storage.getObject<string[]>('user_interests') || [];
  }, []);

  useEffect(() => {
    if (userInterestIds.length > 0) {
      setInterestCats(getInterestCategories(userInterestIds));
    }
  }, [userInterestIds]);

  // ── Smart Feed: real Supabase data with algorithm ranking ──
  const { location } = useLocation();
  const {
    stories: feedStories,
    loading: feedLoading,
    refresh: refreshFeed,
  } = useSmartFeed(
    location?.lat ?? null,
    location?.lng ?? null,
    userInterestIds,
  );

  // Convert feed stories to the shape the UI expects, fallback to mock
  const sortedStories = React.useMemo(() => {
    if (feedStories.length > 0) {
      return feedStories.slice(0, 5).map((s: FeedStory, i: number) => ({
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
        user: { id: s.user_id, name: s.user_name, photo: s.user_avatar, score: s.user_score },
        image: s.media_url || CARD_IMAGES[s.category] || CARD_IMAGES.hangout,
        engagement: STORY_ENGAGEMENT[i % STORY_ENGAGEMENT.length],
        score: s._score,
      }));
    }
    // Fallback to mock data
    return interestCats.length > 0 ? scoredStories(interestCats) : FEATURED_STORIES;
  }, [feedStories, interestCats]);

  // Reanimated shared values — run on UI thread
  const activeCardIndex = useSharedValue(0);
  const cardDragX = useSharedValue(0);
  const activeArcIndex = useSharedValue(3);
  const arcDragX = useSharedValue(0);

  // Track active story for context row
  const [activeStoryIdx, setActiveStoryIdx] = useState(0);
  const [statsOpen, setStatsOpen] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshFeed();
      showToast('Feed refreshed', Soul.copy.refreshing());
    } catch {
      showToast('Refresh failed', 'Check your connection', 'error');
    } finally {
      setRefreshing(false);
    }
  }, [refreshFeed]);

  const updateActiveStory = useCallback((idx: number) => {
    setActiveStoryIdx(idx);
    setStatsOpen(false);
  }, []);

  const doHaptic = useCallback(() => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const springToCard = useCallback((index: number) => {
    cardIndexRef.current = index;
    activeCardIndex.value = withSpring(index, SPRING_CONFIG);
    // Map to real story index using modulo
    const realIdx = ((index % TOTAL_CARDS) + TOTAL_CARDS) % TOTAL_CARDS;
    updateActiveStory(realIdx);
  }, [activeCardIndex, updateActiveStory]);

  const nextCard = useCallback(() => {
    doHaptic();
    const next = cardIndexRef.current + 1;
    springToCard(next);
  }, [springToCard, doHaptic]);

  const prevCard = useCallback(() => {
    doHaptic();
    const prev = cardIndexRef.current - 1;
    springToCard(prev);
  }, [springToCard, doHaptic]);

  // Gesture handler for swipe — runs entirely on UI thread
  const panGesture = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      cardDragX.value = e.translationX;
    })
    .onEnd((e) => {
      cardDragX.value = withSpring(0, { damping: 24, stiffness: 240 });
      if (Math.abs(e.translationX) > SWIPE_THRESHOLD || Math.abs(e.velocityX) > 400) {
        if (e.translationX < 0) {
          runOnJS(nextCard)();
        } else {
          runOnJS(prevCard)();
        }
      }
    });

  const springToArc = useCallback((index: number) => {
    arcCenterRef.current = index;
    doHaptic();
    activeArcIndex.value = withSpring(index, ARC_SPRING);
  }, [activeArcIndex, doHaptic]);

  const nextArc = useCallback(() => {
    const next = arcCenterRef.current + 1;
    arcCenterRef.current = next;
    doHaptic();
    activeArcIndex.value = withSpring(next, ARC_SPRING);
  }, [activeArcIndex, doHaptic]);

  const prevArc = useCallback(() => {
    const prev = arcCenterRef.current - 1;
    arcCenterRef.current = prev;
    doHaptic();
    activeArcIndex.value = withSpring(prev, ARC_SPRING);
  }, [activeArcIndex, doHaptic]);

  // Swipe gesture for arc avatars
  const arcPanGesture = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      arcDragX.value = e.translationX;
    })
    .onEnd((e) => {
      arcDragX.value = withSpring(0, { damping: 22, stiffness: 220 });
      const threshold = SW * 0.1;
      if (Math.abs(e.translationX) > threshold || Math.abs(e.velocityX) > 400) {
        if (e.translationX < 0) {
          runOnJS(nextArc)();
        } else {
          runOnJS(prevArc)();
        }
      }
    });

  const activeStory = sortedStories[activeStoryIdx] || sortedStories[0];

  if (!activeStory) return <View style={st.root} />;

  return (
    <View style={st.root}>
      {/* ── Branded background image ── */}
      <Image
        source={require('@/assets/images/bg-branded.jpeg')}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        pointerEvents="none"
      />

      {/* ── Liquid Glass Navbar ── */}
      <GlassNavbar scrollY={navScrollY} dark>
        <View style={st.headerLeft}>
          <Ionicons name="location" size={18} color={Brand.primaryLight} />
          <Text style={st.headerBrand}>TawTaw</Text>
        </View>
        <View style={{ flex: 1 }} />
        <View style={st.headerRight}>
          <TouchableOpacity style={st.iconBtn} activeOpacity={0.6} accessibilityRole="button" accessibilityLabel="Nearby map" onPress={() => router.push('/nearby-map')}>
            <View style={st.iconBtnInner}>
              <Ionicons name="map-outline" size={20} color="rgba(255,255,255,0.85)" />
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} activeOpacity={0.6} accessibilityRole="button" accessibilityLabel="Favorites" onPress={() => showToast('Favorites coming soon', 'done')}>
            <View style={st.iconBtnInner}>
              <Ionicons name="heart-outline" size={22} color="rgba(255,255,255,0.85)" />
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} activeOpacity={0.6} accessibilityRole="button" accessibilityLabel="Messages" onPress={() => showToast('Messages coming soon', 'done')}>
            <View style={st.iconBtnInner}>
              <Ionicons name="chatbubble-outline" size={20} color="rgba(255,255,255,0.85)" />
            </View>
          </TouchableOpacity>
        </View>
      </GlassNavbar>

      <ReAnimated.ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scroll}
        onScroll={navScrollHandler}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Brand.primary} colors={[Brand.primary]} />
        }
      >
        {/* ── Soul: Time-aware greeting ── */}
        <MotiView
          from={{ opacity: 0, translateY: -8 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 20, delay: 0 }}
          style={{ paddingHorizontal: Spacing.screen, marginTop: 14, marginBottom: 2 }}
        >
          <Text style={{ fontFamily: Font.displayBold, fontSize: 22, color: '#FFFFFF', letterSpacing: -0.3 }}>
            {Soul.getGreeting()}
          </Text>
          <Text style={{ fontFamily: Font.regular, fontSize: 13, color: 'rgba(255,255,255,0.5)', marginTop: 2 }}>
            {Soul.getMood().tagline}
          </Text>
        </MotiView>

        {/* ── Live Activity Ticker ── */}
        {(
          <MotiView
            from={{ opacity: 0, translateY: -10 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 18, delay: 50 }}
            style={{ paddingHorizontal: Spacing.screen, marginTop: 12, marginBottom: 4 }}
          >
            <LiveTicker
              items={[
                'Sara is offering a ride to La Marsa',
                'Ahmed posted a new hangout',
                '3 people nearby are sharing stories',
                'Amira has tickets for tonight',
                'Youssef is looking for a hiking buddy',
              ]}
            />
          </MotiView>
        )}

        {/* ── Smart Reminders ── */}
        <ReminderBanners />

        {/* ── Arc Avatar Carousel ── */}
        {(
          <MotiView
            from={{ opacity: 0, translateY: -20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 18, delay: 100 }}
          >
            <View style={st.arcSection}>
              <GestureDetector gesture={arcPanGesture}>
                <ReAnimated.View style={st.arcContainer}>
                  {ARC_USERS.map((user, idx) => (
                    <ArcAvatar
                      key={user.id}
                      user={user}
                      index={idx}
                      activeArcIndex={activeArcIndex}
                      arcDragX={arcDragX}
                      onPress={() => {
                        springToArc(idx);
                        const userStory = MOCK_STORIES.find(s => s.userId === user.id);
                        if (userStory) {
                          router.push(`/story-detail?storyId=${userStory.id}`);
                        }
                      }}
                    />
                  ))}
                </ReAnimated.View>
              </GestureDetector>
            </View>
          </MotiView>
        )}

        {/* ── Premium divider ── */}
        <View style={st.arcDivider}>
          <LinearGradient
            colors={['transparent', 'rgba(255,255,255,0.12)', 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={st.dividerLine}
          />
        </View>

        {/* ── Featured Section Title ── */}
        <MotiView
          from={{ opacity: 0, translateY: 10 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 18, delay: 200 }}
        >
          <View style={st.featuredHeader}>
            <Text style={st.featuredOverline}>CURATED FOR YOU</Text>
            <CharacterReveal
              text="Featured Activities"
              style={st.featuredTitle}
              delay={200}
              stagger={25}
            />
          </View>
        </MotiView>

        {/* ── Fanned Card Carousel with swipe ── */}
        <View style={st.carouselWrap}>
          <GestureDetector gesture={panGesture}>
            <ReAnimated.View style={st.carouselInner}>
              {sortedStories.map((story, idx) => (
                <FeaturedCard
                  key={story.id}
                  story={story}
                  index={idx}
                  activeIndex={activeCardIndex}
                  dragX={cardDragX}
                  onPress={() => router.push(`/card-detail?storyId=${story.id}`)}
                  onUserPress={() => router.push(`/user-profile?userId=${story.userId}`)}
                />
              ))}
            </ReAnimated.View>
          </GestureDetector>

          {/* Nav arrows for card carousel */}
          <View style={st.carouselNav}>
            <TouchableOpacity style={st.carouselArrow} activeOpacity={0.6} onPress={prevCard}>
              <Ionicons name="chevron-back" size={20} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
            <TouchableOpacity style={st.carouselArrow} activeOpacity={0.6} onPress={nextCard}>
              <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
          </View>

          {/* Expand stats arrow */}
          <TouchableOpacity
            style={st.statsToggle}
            onPress={() => {
              setStatsOpen(prev => !prev);
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            activeOpacity={0.7}
          >
            <MotiView
              animate={{ rotate: statsOpen ? '180deg' : '0deg' }}
              transition={{ type: 'spring', damping: 14, stiffness: 140 }}
            >
              <Ionicons name="chevron-down" size={18} color="rgba(255,255,255,0.4)" />
            </MotiView>
          </TouchableOpacity>

          {/* Swipe dots indicator */}
          <View style={st.dotsRow}>
            {sortedStories.map((_, idx) => (
              <CarouselDot key={idx} index={idx} activeIndex={activeCardIndex} />
            ))}
          </View>

          {/* Expandable stats panel */}
          {statsOpen && (
            <MotiView
              from={{ opacity: 0, translateY: -12 }}
              animate={{ opacity: 1, translateY: 0 }}
              exit={{ opacity: 0, translateY: -12 }}
              transition={{ type: 'spring', damping: 18, stiffness: 160 }}
            >
              <View style={st.statsPanel}>
                {/* Stats row */}
                <View style={st.statsRow}>
                  <View style={st.statItem}>
                    <View style={[st.statIconWrap, { backgroundColor: Brand.pink + '25' }]}>
                      <Heart size={16} color={Brand.pink} fill={Brand.pink} strokeWidth={0} />
                    </View>
                    <AnimatedCounter value={activeStory.engagement.likes} style={st.statValue} />
                    <Text style={st.statLabel}>Likes</Text>
                  </View>
                  <View style={st.statItem}>
                    <View style={[st.statIconWrap, { backgroundColor: Brand.accent + '25' }]}>
                      <MessageCircle size={16} color={Brand.accentLight} fill={Brand.accentLight} strokeWidth={0} />
                    </View>
                    <AnimatedCounter value={activeStory.engagement.comments} style={st.statValue} />
                    <Text style={st.statLabel}>Comments</Text>
                  </View>
                  <View style={st.statItem}>
                    <View style={[st.statIconWrap, { backgroundColor: Brand.success + '25' }]}>
                      <Share2 size={16} color={Brand.success} strokeWidth={2.5} />
                    </View>
                    <AnimatedCounter value={activeStory.engagement.shares} style={st.statValue} />
                    <Text style={st.statLabel}>Shares</Text>
                  </View>
                  <View style={st.statItem}>
                    <View style={[st.statIconWrap, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                      <Eye size={16} color="rgba(255,255,255,0.6)" strokeWidth={2.5} />
                    </View>
                    <AnimatedCounter value={activeStory.engagement.views} style={st.statValue} />
                    <Text style={st.statLabel}>Views</Text>
                  </View>
                </View>

                {/* Recent feed */}
                <View style={st.feedSection}>
                  <Text style={st.feedTitle}>Recent Activity</Text>
                  {activeStory.engagement.feed.map((item, idx) => (
                    <MotiView
                      key={`${activeStory.id}-${idx}`}
                      from={{ opacity: 0, translateX: -10 }}
                      animate={{ opacity: 1, translateX: 0 }}
                      transition={{ type: 'spring', damping: 18, delay: idx * 80 }}
                    >
                      <View style={st.feedItem}>
                        <BrandAvatar name={item.user} size={30} showRing={false} />
                        <View style={st.feedContent}>
                          <Text style={st.feedText}>
                            <Text style={st.feedUser}>{item.user} </Text>
                            {item.action}
                          </Text>
                          <Text style={st.feedTime}>{item.time}</Text>
                        </View>
                      </View>
                    </MotiView>
                  ))}
                </View>
              </View>
            </MotiView>
          )}
        </View>

        {/* ── Nearby Map CTA ── */}
        {(
          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 18, delay: 350 }}
            style={{ paddingHorizontal: Spacing.screen, marginTop: 4 }}
          >
            <View style={st.sectionDivider}>
              <LinearGradient
                colors={['transparent', 'rgba(255,255,255,0.08)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={st.dividerLine}
              />
            </View>

            <TiltCard
              onPress={() => router.push('/nearby-map')}
              intensity={6}
              pressScale={0.98}
              style={st.nearbyBanner}
            >
              {/* Black background */}
              <View style={[StyleSheet.absoluteFill, { backgroundColor: '#000000', borderRadius: BorderRadius.card }]} />
              {/* Animated icon video */}
              <NearbyVideo />

              {/* Center content */}
              <View style={st.nearbyTextWrap}>
                <View style={st.nearbyTitleRow}>
                  <Text style={st.nearbyTitle}>Explore Nearby</Text>
                  <MotiView
                    from={{ opacity: 0.5 }}
                    animate={{ opacity: 1 }}
                    transition={{ type: 'timing', duration: 1200, loop: true }}
                  >
                    <View style={st.nearbyLiveDot} />
                  </MotiView>
                  <Text style={st.nearbyLiveText}>LIVE</Text>
                </View>
                <Text style={st.nearbySubtitle}>
                  See {HOT_ACTIVITIES.length}+ people sharing stories around you
                </Text>
              </View>

              {/* Right arrow */}
              <View style={st.nearbyArrow}>
                <MotiView
                  from={{ translateX: -2 }}
                  animate={{ translateX: 3 }}
                  transition={{ type: 'timing', duration: 1000, loop: true }}
                >
                  <Navigation size={18} color={Brand.hangout} strokeWidth={2.5} />
                </MotiView>
              </View>

              {/* Top shine line */}
              <LinearGradient
                colors={['transparent', 'rgba(212,118,78,0.15)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={st.nearbyShine}
                pointerEvents="none"
              />
              {/* Border glow */}
              <View style={st.nearbyBorderGlow} pointerEvents="none" />
            </TiltCard>
          </MotiView>
        )}

        <View style={{ height: 40 }} />
      </ReAnimated.ScrollView>

      {/* Bottom fade above tab bar */}
      <LinearGradient
        colors={['transparent', 'rgba(42,21,32,0.85)', '#2A1520']}
        style={st.bottomFade}
        pointerEvents="none"
      />
    </View>
  );
}

const st = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#2A1520',
  },

  // ── Bottom fade ──
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 10,
  },

  // ── Atmospheric orbs ──
  orbA: {
    position: 'absolute',
    top: -80,
    right: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: Brand.primary,
    opacity: 0.06,
  },
  orbB: {
    position: 'absolute',
    top: '40%',
    left: -80,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: Brand.pink,
    opacity: 0.04,
  },
  orbC: {
    position: 'absolute',
    bottom: '15%',
    right: -40,
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: Brand.accent,
    opacity: 0.035,
  },

  // ── Header ──
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerBrand: {
    fontSize: 26,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    position: 'relative',
  },
  iconBtnInner: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: Brand.pink,
    borderWidth: 2,
    borderColor: '#2A1520',
  },
  scroll: {
    paddingTop: GLASS_NAVBAR_HEIGHT,
    paddingBottom: 120,
  },

  // ── Arc Avatar Carousel ──
  arcSection: {
    height: 140,
    marginTop: 20,
    overflow: 'visible',
  },
  arcContainer: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  arcItem: {
    position: 'absolute',
    alignItems: 'center',
  },
  arcGlow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Brand.primary,
    top: -7,
    left: -7,
    shadowColor: Brand.pink,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 6,
  },
  arcRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2A1520',
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcName: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
    marginTop: 5,
    width: 72,
  },
  arcNameCenter: {
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  arcLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'center',
    marginTop: 3,
    backgroundColor: Brand.primary,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    shadowColor: Brand.pink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 4,
  },
  arcLiveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#4AFF8B',
  },
  arcLiveText: {
    fontSize: 9,
    fontFamily: Font.bold,
    color: '#FFF',
    letterSpacing: 0.5,
  },

  // ── Premium divider ──
  arcDivider: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 14,
    paddingHorizontal: Spacing.screen * 2,
  },
  dividerLine: {
    height: 1,
    width: '100%',
    borderRadius: 1,
  },

  // ── Featured header ──
  featuredHeader: {
    paddingHorizontal: Spacing.screen,
    marginBottom: 6,
    alignItems: 'center',
    gap: 4,
  },
  featuredOverline: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: '#F5E6B8',
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  featuredTitle: {
    fontSize: 28,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    textAlign: 'center',
  },

  // ── Fanned Card Carousel ──
  carouselWrap: {
    marginBottom: 24,
    overflow: 'visible',
  },
  carouselInner: {
    height: 380,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  featuredCardWrap: {
    position: 'absolute',
    width: CARD_W,
    transformOrigin: 'center bottom',
  },
  cardShadowCenter: {
    shadowColor: Brand.primaryDark,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.6,
    shadowRadius: 36,
    elevation: 20,
  },
  cardShadowSide: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  cardShadowFar: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  featuredCard: {
    width: CARD_W,
    backgroundColor: '#111111',
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardAccentLine: {
    height: 2.5,
    width: '100%',
  },
  cardImageWrap: {
    height: 150,
    width: '100%',
    position: 'relative',
    backgroundColor: '#2A1520',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImageGradient: {
    ...StyleSheet.absoluteFillObject,
  },
  catPill: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  catPillText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: '#FFF',
  },
  distPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  distText: {
    fontSize: 10,
    fontFamily: Font.semibold,
    color: '#FFF',
  },
  cardBody: {
    padding: 14,
    gap: 6,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: Font.displaySemiBold,
    color: '#FFFFFF',
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  cardDesc: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 17,
  },
  cardInfoRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  infoPillText: {
    fontSize: 10,
    fontFamily: Font.bold,
  },
  cardUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  cardUserName: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.8)',
    flex: 1,
  },

  // ── Nav ──
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    marginTop: 16,
  },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  carouselNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginTop: -190,
    marginBottom: 178,
    zIndex: 10,
  },
  carouselArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    marginTop: 12,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },

  // ── Stats toggle & panel ──
  statsToggle: {
    alignSelf: 'center',
    marginTop: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statsPanel: {
    marginTop: 14,
    marginHorizontal: Spacing.screen,
    backgroundColor: '#111111',
    borderRadius: BorderRadius.card,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 16,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.45)',
  },
  feedSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  feedTitle: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.6)',
    marginBottom: 10,
  },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  feedContent: {
    flex: 1,
  },
  feedText: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.55)',
    lineHeight: 18,
  },
  feedUser: {
    fontFamily: Font.semibold,
    color: '#FFFFFF',
  },
  feedTime: {
    fontSize: 11,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.35)',
    marginTop: 1,
  },

  // ── Section headers ──
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.screen,
    marginBottom: 14,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  seeAll: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: Brand.pink,
  },
  sectionDivider: {
    paddingHorizontal: Spacing.screen * 2,
    marginBottom: 20,
    marginTop: 4,
  },

  // ── Nearby Map CTA ──
  nearbyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    padding: 16,
    gap: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(212,118,78,0.2)',
  },
  nearbyVideoWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: '#000000',
    overflow: 'hidden',
    zIndex: 1,
  },
  nearbyTextWrap: {
    flex: 1,
    gap: 4,
    zIndex: 1,
  },
  nearbyTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nearbyTitle: {
    fontSize: 17,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  nearbyLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ADE80',
  },
  nearbyLiveText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: '#4ADE80',
    letterSpacing: 1.5,
  },
  nearbySubtitle: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.5)',
    lineHeight: 16,
  },
  nearbyArrow: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(212,118,78,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  nearbyShine: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
  },
  nearbyBorderGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(212,118,78,0.08)',
  },
});

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  Animated,
  Share,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Brand, Font, Shadows, BorderRadius, Spacing, Springs } from '../constants/theme';
import { getStoryById, getUserById, MOCK_USERS } from '../constants/mockData';
import { CATEGORIES } from '../constants/categories';
import BrandAvatar from '../components/ui/BrandAvatar';
import { showToast } from '../components/ui/Toast';
import { StoryService } from '../services/stories';
import { RequestService } from '../services/requests';
import { Soul } from '../services/soul';
import BurningTimer from '../components/ui/BurningTimer';
import { KarmaBadgeRow } from '../components/ui/KarmaBadges';
import { LiveReactionCard } from '../components/ui/LiveReactions';

function formatExpiry(expiresAt: string): string {
  const remaining = new Date(expiresAt).getTime() - Date.now();
  if (remaining <= 0) return 'Expired';
  const mins = Math.floor(remaining / 60000);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h left`;
}

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const HERO_H = SCREEN_H * 0.50;
const STATUS_H = Platform.OS === 'ios' ? 56 : 40;

const CATEGORY_ICONS: Record<string, string> = {
  hangout: 'people',
  ride: 'car-sport',
  tickets: 'ticket',
  event: 'sparkles',
  service: 'briefcase',
  activity: 'fitness',
};

const HERO_IMAGES: Record<string, string> = {
  hangout: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=800&h=600&fit=crop',
  ride: 'https://images.unsplash.com/photo-1449965408869-ebd3fee7b519?w=800&h=600&fit=crop',
  tickets: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&h=600&fit=crop',
  event: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&h=600&fit=crop',
  service: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800&h=600&fit=crop',
  activity: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&h=600&fit=crop',
};

export default function CardDetailScreen() {
  const router = useRouter();
  const { storyId } = useLocalSearchParams<{ storyId: string }>();

  // Try Supabase first (UUID), fallback to mock (s1, s2, etc.)
  const [story, setStory] = useState<any>(getStoryById(storyId || 's1'));
  const [user, setUser] = useState<any>(story ? getUserById(story?.userId) : null);
  const [requestSent, setRequestSent] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!storyId) return;
    // If it looks like a UUID, fetch from Supabase
    if (storyId.length > 10 && storyId.includes('-')) {
      setLoading(true);
      StoryService.getStory(storyId).then((data: any) => {
        if (data) {
          setStory({
            id: data.id,
            userId: data.user_id,
            userName: data.profiles?.name || 'Host',
            category: data.category,
            title: data.title,
            description: data.description || '',
            distance: '—',
            time: new Date(data.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            seats: data.seats,
            price: Number(data.price),
            expiresIn: formatExpiry(data.expires_at),
            mediaType: data.media_type,
            media_url: data.media_url,
          });
          setUser({
            id: data.user_id,
            name: data.profiles?.name || 'Host',
            photo: data.profiles?.avatar_url || null,
            score: Number(data.profiles?.score) || 0,
            bio: '',
            meetups: 0,
            storiesPosted: 0,
            location: '',
          });
        }
      }).catch(() => { showToast('Failed to load story', 'error'); }).finally(() => setLoading(false));
    }
  }, [storyId]);

  const category = CATEGORIES.find(c => c.id === story?.category);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(1.08)).current;
  const titleSlide = useRef(new Animated.Value(30)).current;
  const titleFade = useRef(new Animated.Value(0)).current;
  const cardSlide = useRef(new Animated.Value(50)).current;
  const cardFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(heroScale, { toValue: 1, ...Springs.gentle, useNativeDriver: true }),
      Animated.timing(titleFade, { toValue: 1, duration: 600, delay: 200, useNativeDriver: true }),
      Animated.spring(titleSlide, { toValue: 0, delay: 200, ...Springs.gentle, useNativeDriver: true }),
      Animated.timing(cardFade, { toValue: 1, duration: 500, delay: 400, useNativeDriver: true }),
      Animated.spring(cardSlide, { toValue: 0, delay: 400, ...Springs.gentle, useNativeDriver: true }),
    ]).start();
  }, []);

  // CTA bounce
  const ctaScale = useRef(new Animated.Value(1)).current;

  const handleRequestAccess = async () => {
    // Bounce the button
    Animated.sequence([
      Animated.spring(ctaScale, { toValue: 0.88, damping: 12, stiffness: 400, mass: 0.2, useNativeDriver: true }),
      Animated.spring(ctaScale, { toValue: 1, damping: 8, stiffness: 180, mass: 0.3, useNativeDriver: true }),
    ]).start();
    Soul.hapticCelebrate();
    setRequestSent(true);
    showToast('Knock sent!', Soul.copy.requestSent());
    try {
      await RequestService.sendRequest(story.id, 'I\'d like to join!');
    } catch {
      setRequestSent(false);
      showToast('Request failed', 'error');
    }
  };

  const navigateToProfile = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (user) {
      router.push({ pathname: '/user-profile', params: { userId: user.id } });
    }
  };

  if (!story) {
    return (
      <View style={[styles.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: Brand.textSecondary, fontSize: 16, fontFamily: Font.medium }}>
          Story not found
        </Text>
      </View>
    );
  }

  const heroImage = story.media_url || HERO_IMAGES[story.category] || HERO_IMAGES.hangout;
  const catColor = category?.color || Brand.primary;
  const participants = MOCK_USERS.slice(0, 3);
  const extraCount = Math.max(0, story.seats + 5 - 3);

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* ═══ IMMERSIVE HERO ═══ */}
        <View style={styles.heroContainer}>
          <Animated.View style={[styles.heroImageWrap, { transform: [{ scale: heroScale }] }]}>
            <Image source={{ uri: heroImage }} style={styles.heroImage} contentFit="cover" transition={300} />
          </Animated.View>

          {/* Cinematic gradient */}
          <LinearGradient
            colors={['rgba(0,0,0,0.35)', 'transparent', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.75)']}
            locations={[0, 0.3, 0.55, 1]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />

          {/* Top bar */}
          <View style={styles.headerBar}>
            <TouchableOpacity
              style={styles.glassBtn}
              onPress={() => (router.canGoBack() ? router.back() : router.push('/(tabs)'))}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <BlurView intensity={30} tint="dark" style={styles.glassBtnBlur}>
                <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
              </BlurView>
            </TouchableOpacity>
            <View style={styles.headerRight}>
              <TouchableOpacity style={styles.glassBtn} activeOpacity={0.7} onPress={() => Share.share({ message: `Check out "${story.title}" on TawTaw!` })}>
                <BlurView intensity={30} tint="dark" style={styles.glassBtnBlur}>
                  <Ionicons name="share-outline" size={18} color="#FFFFFF" />
                </BlurView>
              </TouchableOpacity>
              <TouchableOpacity style={styles.glassBtn} activeOpacity={0.7} onPress={() => Alert.alert('Options', '', [{ text: 'Report', style: 'destructive' }, { text: 'Cancel', style: 'cancel' }])}>
                <BlurView intensity={30} tint="dark" style={styles.glassBtnBlur}>
                  <Ionicons name="ellipsis-horizontal" size={18} color="#FFFFFF" />
                </BlurView>
              </TouchableOpacity>
            </View>
          </View>

          {/* Title on hero */}
          <Animated.View style={[styles.heroContent, { opacity: titleFade, transform: [{ translateY: titleSlide }] }]}>
            <View style={[styles.categoryPill, { backgroundColor: (catColor) + '40' }]}>
              <Ionicons name={(CATEGORY_ICONS[story.category] || 'layers') as any} size={14} color="#FFFFFF" />
              <Text style={styles.categoryPillText}>{category?.label || 'Story'}</Text>
            </View>
            <Text style={styles.heroTitle}>{story.title}</Text>
            <View style={styles.heroMeta}>
              <View style={styles.heroMetaItem}>
                <Ionicons name="time-outline" size={15} color="rgba(255,255,255,0.8)" />
                <Text style={styles.heroMetaText}>{story.expiresIn}</Text>
              </View>
              <View style={styles.heroMetaDot} />
              <View style={styles.heroMetaItem}>
                <Ionicons name="location-outline" size={15} color="rgba(255,255,255,0.8)" />
                <Text style={styles.heroMetaText}>{story.distance} away</Text>
              </View>
            </View>
          </Animated.View>

          {/* Bottom fade */}
          <LinearGradient
            colors={['transparent', '#1A0E1420', '#1A0E14BB', '#1A0E14']}
            locations={[0, 0.3, 0.65, 1]}
            style={styles.heroFade}
            pointerEvents="none"
          />
        </View>

        {/* ═══ Floating Host Card ═══ */}
        <Animated.View style={[styles.hostCardOuter, { opacity: cardFade, transform: [{ translateY: cardSlide }] }]}>
          <View style={styles.hostCard}>
            <TouchableOpacity
              style={styles.hostRow}
              onPress={navigateToProfile}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="View host profile"
            >
              <BrandAvatar
                name={story.userName}
                size={52}
                ringColors={category?.gradient as any || Brand.gradient}
              />
              <View style={styles.hostInfo}>
                <Text style={styles.hostName}>{story.userName}</Text>
                <KarmaBadgeRow
                  badges={['verified', 'five_star', 'good_host']}
                  size="sm"
                  maxShow={3}
                />
              </View>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.8} onPress={() => router.push({ pathname: '/chat', params: { userId: story.userId, userName: story.userName } })}>
              <LinearGradient
                colors={Brand.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.messageBtn}
              >
                <Ionicons name="chatbubble" size={14} color="#FFF" />
                <Text style={styles.messageBtnText}>Message</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* ═══ CONTENT CARDS ═══ */}
        <View style={styles.content}>
          {/* Info chips */}
          <View style={styles.infoChipsRow}>
            <View style={styles.infoChip}>
              <View style={[styles.infoChipIcon, { backgroundColor: Brand.pink + '25' }]}>
                <Ionicons name="people" size={18} color={Brand.pink} />
              </View>
              <View>
                <Text style={styles.infoChipValue}>{story.seats}</Text>
                <Text style={styles.infoChipLabel}>Spots left</Text>
              </View>
            </View>
            <View style={styles.infoChip}>
              <BurningTimer
                expiresIn={story.expiresIn}
                size={48}
                strokeWidth={3}
                category={story.category}
              />
              <View>
                <Text style={styles.infoChipValue}>{story.expiresIn}</Text>
                <Text style={styles.infoChipLabel}>Remaining</Text>
              </View>
            </View>
          </View>

          {/* About */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.description}>{story.description}</Text>
          </View>

          {/* Price */}
          <View style={styles.card}>
            <View style={styles.priceRow}>
              <View>
                <Text style={styles.sectionTitle}>Price</Text>
                <Text style={styles.priceValue}>
                  {story.price > 0 ? `${story.price} DT` : 'Free'}
                </Text>
              </View>
              {story.price === 0 && (
                <View style={styles.freeBadge}>
                  <Ionicons name="gift" size={14} color={Brand.success} />
                  <Text style={styles.freeBadgeText}>No cost</Text>
                </View>
              )}
            </View>
          </View>

          {/* Location */}
          <View style={styles.card}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Location</Text>
              <View style={styles.distancePill}>
                <Ionicons name="navigate" size={12} color="rgba(255,255,255,0.7)" />
                <Text style={styles.distancePillText}>{story.distance}</Text>
              </View>
            </View>
            <View style={styles.mapContainer}>
              <LinearGradient
                colors={['rgba(255,255,255,0.05)', 'rgba(255,255,255,0.02)']}
                style={styles.mapPlaceholder}
              >
                <View style={styles.mapPin}>
                  <Ionicons name="location" size={22} color="#FFFFFF" />
                </View>
              </LinearGradient>
            </View>
          </View>

          {/* Participants */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Who's interested</Text>
            <View style={styles.participantsRow}>
              <View style={styles.avatarStack}>
                {participants.map((p, i) => (
                  <View
                    key={p.id}
                    style={[styles.stackedAvatar, { marginLeft: i === 0 ? 0 : -12 }]}
                  >
                    <View style={styles.stackedAvatarInner}>
                      <Text style={styles.stackedAvatarText}>{p.name.charAt(0)}</Text>
                    </View>
                  </View>
                ))}
                {extraCount > 0 && (
                  <View style={[styles.stackedAvatar, { marginLeft: -12 }]}>
                    <View style={styles.stackedAvatarExtra}>
                      <Text style={styles.stackedAvatarExtraText}>+{extraCount}</Text>
                    </View>
                  </View>
                )}
              </View>
              <Text style={styles.participantCount}>
                {participants.length + extraCount} interested
              </Text>
            </View>
          </View>

          {/* Reactions — bubbles float up from here */}
          <View style={[styles.card, { overflow: 'visible', zIndex: 50 }]}>
            <Text style={styles.sectionTitle}>Reactions</Text>
            <LiveReactionCard />
          </View>
        </View>
      </ScrollView>

      {/* ═══ Fixed Bottom CTA ═══ */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomBarInner}>
          {!requestSent ? (
            <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
              <TouchableOpacity
                onPress={handleRequestAccess}
                activeOpacity={0.85}
                style={styles.ctaTouchable}
                accessibilityRole="button"
                accessibilityLabel="Request access"
              >
                <LinearGradient
                  colors={[Brand.primaryLight, Brand.primary, Brand.primaryDark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaButton}
                >
                  <View style={styles.ctaShine} pointerEvents="none" />
                  <Text style={styles.ctaText}>Knock</Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFF" style={{ marginLeft: 8 }} />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <Animated.View style={{ opacity: fadeAnim }}>
              <View style={styles.ctaSent}>
                <Ionicons name="checkmark-circle" size={22} color={Brand.success} />
                <Text style={styles.ctaSentText}>Knocked!</Text>
              </View>
            </Animated.View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A0E14',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 130,
  },

  // ═══ HERO ═══
  heroContainer: {
    width: '100%',
    height: HERO_H,
    overflow: 'hidden',
  },
  heroImageWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 150,
    zIndex: 5,
  },

  // Header bar
  headerBar: {
    position: 'absolute',
    top: STATUS_H,
    left: Spacing.screen,
    right: Spacing.screen,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  glassBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
  },
  glassBtnBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  // Hero content
  heroContent: {
    position: 'absolute',
    top: '35%',
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.screen,
    alignItems: 'center',
    zIndex: 10,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: 12,
  },
  categoryPillText: {
    fontSize: 12,
    fontFamily: Font.semibold,
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 32,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 38,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  heroMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroMetaText: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.85)',
  },
  heroMetaDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },

  // ═══ HOST CARD ═══
  hostCardOuter: {
    marginTop: -30,
    marginHorizontal: Spacing.screen,
    zIndex: 15,
  },
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  hostInfo: {
    flex: 1,
  },
  hostName: {
    fontSize: 16,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  messageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: BorderRadius.full,
  },
  messageBtnText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: '#FFFFFF',
  },

  // ═══ CONTENT ═══
  content: {
    paddingHorizontal: Spacing.screen,
    paddingTop: 16,
    overflow: 'visible',
    zIndex: 1,
  },

  // Info chips
  infoChipsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  infoChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  infoChipIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoChipValue: {
    fontSize: 18,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  infoChipLabel: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Cards
  card: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.card,
    padding: 20,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: Font.displaySemiBold,
    color: '#FFFFFF',
    marginBottom: 10,
  },
  description: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.65)',
    lineHeight: 24,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceValue: {
    fontSize: 22,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  freeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Brand.success + '15',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  freeBadgeText: {
    fontSize: 12,
    fontFamily: Font.semibold,
    color: Brand.success,
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 10,
  },
  distancePillText: {
    fontSize: 12,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.7)',
  },

  // Map
  mapContainer: {
    borderRadius: 18,
    overflow: 'hidden',
    height: 160,
  },
  mapPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapPin: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
    shadowColor: Brand.primary,
    shadowOpacity: 0.35,
    borderWidth: 4,
    borderColor: '#FFFFFF',
  },

  // Participants
  participantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarStack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stackedAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2.5,
    borderColor: '#1A0E14',
  },
  stackedAvatarInner: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackedAvatarText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.8)',
  },
  stackedAvatarExtra: {
    flex: 1,
    borderRadius: 18,
    backgroundColor: Brand.pink + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stackedAvatarExtraText: {
    fontSize: 12,
    fontFamily: Font.bold,
    color: Brand.pink,
  },
  participantCount: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.5)',
  },

  // ═══ BOTTOM CTA ═══
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(26,14,20,0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  bottomBarInner: {
    paddingHorizontal: Spacing.screen,
    paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  ctaTouchable: {
    borderRadius: 18,
    overflow: 'hidden',
    ...Shadows.lg,
    shadowColor: Brand.primary,
    shadowOpacity: 0.3,
  },
  ctaButton: {
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  ctaText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  ctaSent: {
    height: 56,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(61,153,112,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(61,153,112,0.35)',
  },
  ctaSentText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: Brand.success,
  },
});

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Dimensions,
  Platform,
  Animated,
  ImageBackground,
  StatusBar,
  Share,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius, Spacing } from '../constants/theme';
import { MOCK_STORIES, MOCK_USERS, getUserById } from '../constants/mockData';
import { CATEGORIES } from '../constants/categories';
import BrandAvatar from '../components/ui/BrandAvatar';
import { showToast } from '../components/ui/Toast';
import { RequestService } from '../services/requests';
import { Soul } from '../services/soul';

const { width: SW, height: SH } = Dimensions.get('window');
const STATUS_H = Platform.OS === 'ios' ? 56 : 36;
const STORY_DURATION = 15000;

const CATEGORY_ICONS: Record<string, string> = {
  hangout: 'people',
  ride: 'car-sport',
  tickets: 'ticket',
  event: 'sparkles',
  service: 'briefcase',
  activity: 'fitness',
};

const HERO_IMAGES: Record<string, string> = {
  hangout: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=800&h=1200&fit=crop',
  ride: 'https://images.unsplash.com/photo-1449965408869-ebd3fee7b519?w=800&h=1200&fit=crop',
  tickets: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&h=1200&fit=crop',
  event: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800&h=1200&fit=crop',
  service: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=800&h=1200&fit=crop',
  activity: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800&h=1200&fit=crop',
};

export default function StoryDetailScreen() {
  const router = useRouter();
  const { storyId } = useLocalSearchParams<{ storyId: string }>();

  // Support both mock IDs (s1, s2) and Supabase UUIDs
  const [supaStory, setSupaStory] = useState<any>(null);
  const [supaUser, setSupaUser] = useState<any>(null);

  const isUUID = storyId && storyId.length > 10 && storyId.includes('-');

  useEffect(() => {
    if (!isUUID || !storyId) return;
    (async () => {
      try {
        const { StoryService } = await import('../services/stories');
        const raw = await StoryService.getStory(storyId) as any;
        if (raw) {
          setSupaStory({
            id: raw.id,
            userId: raw.user_id,
            userName: raw.profiles?.name || 'Host',
            category: raw.category,
            title: raw.title,
            description: raw.description || '',
            distance: '—',
            time: '',
            seats: raw.seats,
            price: Number(raw.price),
            expiresIn: '',
            mediaType: raw.media_type,
            latitude: raw.latitude,
            longitude: raw.longitude,
          });
          setSupaUser({
            id: raw.user_id,
            name: raw.profiles?.name || 'Host',
            photo: raw.profiles?.avatar_url || null,
            score: Number(raw.profiles?.score) || 0,
          });
        }
      } catch {
        showToast('Failed to load story', 'error');
      }
    })();
  }, [storyId]);

  // Get stories — Supabase or mock
  const tappedStory = isUUID ? supaStory : MOCK_STORIES.find(s => s.id === (storyId || 's1'));
  const userStories = isUUID
    ? (supaStory ? [supaStory] : [])
    : MOCK_STORIES.filter(s => s.userId === tappedStory?.userId);
  const initialIdx = Math.max(0, userStories.findIndex(s => s.id === (storyId || 's1')));

  const [current, setCurrent] = useState(initialIdx);
  const [requestSent, setRequestSent] = useState<Record<string, boolean>>({});
  const [isPaused, setIsPaused] = useState(false);
  const [liked, setLiked] = useState<Record<string, boolean>>({});
  const [reactions, setReactions] = useState<Record<string, { fire: number; wave: number; curious: number }>>({});
  const [myReaction, setMyReaction] = useState<Record<string, string | null>>({});

  const story = userStories[current] || userStories[0];
  const user = isUUID ? supaUser : (story ? getUserById(story.userId) : null);
  const category = story ? CATEGORIES.find(c => c.id === story.category) : null;
  const catColor = category?.color || Brand.primary;

  if (!story || !user) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000' }}>
        <Text style={{ color: '#fff', fontSize: 16, fontFamily: Font.medium }}>
          {isUUID && !supaStory ? 'Loading...' : 'Story not found'}
        </Text>
      </View>
    );
  }

  // Animations
  const progress = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef<Animated.CompositeAnimation | null>(null);
  const imgFade = useRef(new Animated.Value(0)).current;
  const imgScale = useRef(new Animated.Value(1.08)).current;
  const contentSlide = useRef(new Animated.Value(30)).current;
  const contentFade = useRef(new Animated.Value(0)).current;
  const requestScale = useRef(new Animated.Value(1)).current;
  const likeScale = useRef(new Animated.Value(1)).current;

  // ─── Progress timer (Animated.timing — smooth, no setInterval) ───
  const startProgress = () => {
    progress.setValue(0);
    progressAnim.current = Animated.timing(progress, {
      toValue: 1,
      duration: STORY_DURATION,
      useNativeDriver: false,
    });
    progressAnim.current.start(({ finished }) => {
      if (finished) {
        if (current < userStories.length - 1) {
          setCurrent(prev => prev + 1);
        } else {
          router.back();
        }
      }
    });
  };

  // ─── Entry animation ───
  const runEntry = () => {
    imgFade.setValue(0);
    imgScale.setValue(1.08);
    contentSlide.setValue(30);
    contentFade.setValue(0);

    Animated.parallel([
      Animated.timing(imgFade, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.spring(imgScale, { toValue: 1, damping: 22, stiffness: 160, mass: 0.4, useNativeDriver: true }),
      Animated.timing(contentFade, { toValue: 1, duration: 350, delay: 120, useNativeDriver: true }),
      Animated.spring(contentSlide, { toValue: 0, delay: 120, damping: 22, stiffness: 160, mass: 0.4, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    runEntry();
    startProgress();
    return () => progressAnim.current?.stop();
  }, [current]);

  // ─── Pause / Resume ───
  useEffect(() => {
    if (isPaused) {
      progressAnim.current?.stop();
    } else {
      // Resume from where we left off
      const listenerId = progress.addListener(({ value }) => {
        progress.removeListener(listenerId);
        const remaining = (1 - value) * STORY_DURATION;
        if (remaining > 0) {
          progressAnim.current = Animated.timing(progress, {
            toValue: 1,
            duration: remaining,
            useNativeDriver: false,
          });
          progressAnim.current.start(({ finished }) => {
            if (finished) {
              if (current < userStories.length - 1) {
                setCurrent(prev => prev + 1);
              } else {
                router.back();
              }
            }
          });
        }
      });
      // Trigger the listener
      progress.setValue((progress as any)._value);
    }
  }, [isPaused]);

  // ─── Navigation ───
  const goNext = () => {
    if (current < userStories.length - 1) {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setCurrent(prev => prev + 1);
    } else {
      router.back();
    }
  };

  const goPrev = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (current > 0) {
      setCurrent(prev => prev - 1);
    } else {
      progress.setValue(0);
      startProgress();
    }
  };

  const handlePressIn = () => {
    setIsPaused(true);
    Animated.spring(imgScale, { toValue: 0.98, damping: 22, stiffness: 300, mass: 0.3, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    setIsPaused(false);
    Animated.spring(imgScale, { toValue: 1, damping: 18, stiffness: 200, mass: 0.3, useNativeDriver: true }).start();
  };

  // ─── Actions ───
  const handleRequest = async () => {
    Animated.sequence([
      Animated.spring(requestScale, { toValue: 0.88, damping: 12, stiffness: 400, mass: 0.2, useNativeDriver: true }),
      Animated.spring(requestScale, { toValue: 1, damping: 8, stiffness: 180, mass: 0.3, useNativeDriver: true }),
    ]).start();
    setRequestSent(prev => ({ ...prev, [story.id]: true }));
    Soul.hapticCelebrate();
    showToast('Knock sent!', Soul.copy.requestSent());
    try {
      await RequestService.sendRequest(story.id, `I'd like to join!`);
    } catch {
      setRequestSent(prev => ({ ...prev, [story.id]: false }));
      showToast('Request failed', 'error');
    }
  };

  const handleLike = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Animated.sequence([
      Animated.spring(likeScale, { toValue: 1.4, damping: 8, stiffness: 400, mass: 0.2, useNativeDriver: true }),
      Animated.spring(likeScale, { toValue: 1, damping: 10, stiffness: 200, mass: 0.3, useNativeDriver: true }),
    ]).start();
    setLiked(prev => ({ ...prev, [story.id]: !prev[story.id] }));
  };

  // Quick Reactions — lightweight engagement before full request
  const handleReaction = (type: 'fire' | 'wave' | 'curious') => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const sid = story.id;
    const alreadyReacted = myReaction[sid] === type;
    setMyReaction(prev => ({ ...prev, [sid]: alreadyReacted ? null : type }));
    setReactions(prev => {
      const curr = prev[sid] || { fire: 8, wave: 4, curious: 3 };
      return {
        ...prev,
        [sid]: {
          ...curr,
          [type]: alreadyReacted ? Math.max(0, curr[type] - 1) : curr[type] + 1,
        },
      };
    });
  };

  // Group capacity data — stable values derived from story ID hash
  const totalSpots = story.seats;
  const hashCode = String(story.id).split('').reduce((a: number, c: string) => a + c.charCodeAt(0), 0);
  const filledSpots = Math.min(totalSpots - 1, (hashCode % Math.max(1, Math.floor(totalSpots * 0.7))) + 1);
  const spotsLeft = totalSpots - filledSpots;
  const fillPercent = filledSpots / totalSpots;
  const JOINED_NAMES = ['Sara', 'Khalil', 'Nour', 'Ahmed', 'Amira', 'Youssef'];
  const joinedUsers = JOINED_NAMES.slice(0, filledSpots).join(', ');

  const close = () => {
    progressAnim.current?.stop();
    router.canGoBack() ? router.back() : router.push('/(tabs)');
  };

  if (!story) {
    return (
      <View style={[s.container, { alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: Brand.textSecondary, fontSize: 16, fontFamily: Font.medium }}>
          Story not found
        </Text>
      </View>
    );
  }

  const heroImage = HERO_IMAGES[story.category] || HERO_IMAGES.hangout;
  const isRequested = requestSent[story.id] || false;
  const isLiked = liked[story.id] || false;

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View style={[s.container, { opacity: imgFade }]}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* ═══ Fullscreen Background ═══ */}
      <Animated.View style={[StyleSheet.absoluteFillObject, { transform: [{ scale: imgScale }] }]}>
        <ImageBackground source={{ uri: heroImage }} style={s.bgImage}>
          {/* Dark overlay */}
          <View style={s.overlay} />
          {/* Bottom gradient for readability */}
          <LinearGradient
            colors={['transparent', 'transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.85)']}
            locations={[0, 0.4, 0.65, 1]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />
        </ImageBackground>
      </Animated.View>

      {/* ═══ Tap Zones ═══ */}
      <View style={s.tapZones} pointerEvents="box-none">
        <TouchableWithoutFeedback onPress={goPrev} onPressIn={handlePressIn} onPressOut={handlePressOut}>
          <View style={s.tapLeft} />
        </TouchableWithoutFeedback>
        <TouchableWithoutFeedback onPress={goNext} onPressIn={handlePressIn} onPressOut={handlePressOut}>
          <View style={s.tapRight} />
        </TouchableWithoutFeedback>
      </View>

      {/* ═══ Header: User + Close ═══ */}
      <View style={s.header}>
        <TouchableOpacity
          style={s.headerUser}
          onPress={() => {
            progressAnim.current?.stop();
            if (user) router.push({ pathname: '/user-profile', params: { userId: user.id } });
          }}
          activeOpacity={0.7}
        >
          <BrandAvatar
            name={story.userName}
            size={34}
            ringColors={category?.gradient as any || Brand.gradient}
          />
          <View>
            <Text style={s.headerName}>{story.userName}</Text>
            <Text style={s.headerTime}>{story.time}</Text>
          </View>
        </TouchableOpacity>

        <View style={s.headerActions}>
          <TouchableOpacity onPress={() => Alert.alert('Options', '', [{ text: 'Report', style: 'destructive' }, { text: 'Cancel', style: 'cancel' }])} activeOpacity={0.7} style={s.headerBtn}>
            <Ionicons name="ellipsis-horizontal" size={20} color="#FFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={close} activeOpacity={0.7} style={s.headerBtn} accessibilityRole="button" accessibilityLabel="Close story">
            <Ionicons name="close" size={24} color="#FFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* ═══ Right Side Stats ═══ */}
      <Animated.View style={[s.sideActions, { opacity: contentFade }]}>
        {/* Requests count */}
        <TouchableOpacity activeOpacity={0.7} style={s.sideBtn}>
          <View style={s.sideBtnBg}>
            <Ionicons name="paper-plane" size={20} color="#FFF" />
          </View>
          <Text style={s.sideCount}>{[5, 3, 8, 2, 6, 11, 4, 7][current % 8]}</Text>
          <Text style={s.sideLabel}>Knocks</Text>
        </TouchableOpacity>

        {/* Views count */}
        <TouchableOpacity activeOpacity={0.7} style={s.sideBtn}>
          <View style={s.sideBtnBg}>
            <Ionicons name="eye" size={21} color="#FFF" />
          </View>
          <Text style={s.sideCount}>{[24, 18, 47, 12, 33, 56, 21, 39][current % 8]}</Text>
          <Text style={s.sideLabel}>Views</Text>
        </TouchableOpacity>

        {/* Like */}
        <TouchableOpacity onPress={handleLike} activeOpacity={0.7} style={s.sideBtn} accessibilityRole="button" accessibilityLabel={isLiked ? "Unlike story" : "Like story"}>
          <View style={s.sideBtnBg}>
            <Animated.View style={{ transform: [{ scale: likeScale }] }}>
              <Ionicons
                name={isLiked ? 'heart' : 'heart-outline'}
                size={21}
                color={isLiked ? '#FF4466' : '#FFF'}
              />
            </Animated.View>
          </View>
        </TouchableOpacity>

        {/* Share */}
        <TouchableOpacity activeOpacity={0.7} style={s.sideBtn} onPress={() => Share.share({ message: `Check out "${story.title}" on TawTaw!` })}>
          <View style={s.sideBtnBg}>
            <Ionicons name="share-outline" size={20} color="#FFF" />
          </View>
        </TouchableOpacity>
      </Animated.View>

      {/* ═══ Quick Reactions — lightweight engagement ═══ */}
      <Animated.View style={[s.reactionsRow, { opacity: contentFade }]}>
        {([
          { type: 'fire' as const, icon: 'flame', activeColor: '#FF6B35' },
          { type: 'wave' as const, icon: 'hand-left', activeColor: '#FFD700' },
          { type: 'curious' as const, icon: 'help-circle', activeColor: '#60A5FA' },
        ]).map(({ type, icon, activeColor }) => {
          const isActive = myReaction[story.id] === type;
          const count = (reactions[story.id] || { fire: 7, wave: 3, curious: 2 })[type];
          return (
            <TouchableOpacity
              key={type}
              onPress={() => handleReaction(type)}
              activeOpacity={0.7}
              style={[s.reactionChip, isActive && { backgroundColor: activeColor + '30', borderColor: activeColor + '50' }]}
            >
              <Ionicons name={icon as any} size={16} color={isActive ? activeColor : 'rgba(255,255,255,0.6)'} />
              <Text style={[s.reactionCount, isActive && { color: activeColor }]}>{count}</Text>
            </TouchableOpacity>
          );
        })}
      </Animated.View>

      {/* ═══ Bottom Content ═══ */}
      <Animated.View style={[s.bottom, { opacity: contentFade, transform: [{ translateY: contentSlide }] }]}>
        {/* Category + Info */}
        <View style={s.storyMeta}>
          <View style={[s.catBadge, { backgroundColor: catColor + '40' }]}>
            <Ionicons name={(CATEGORY_ICONS[story.category] || 'layers') as any} size={12} color="#FFF" />
            <Text style={s.catText}>{category?.label}</Text>
          </View>
          <View style={s.metaPills}>
            <View style={s.metaPill}>
              <Ionicons name="location" size={11} color="rgba(255,255,255,0.7)" />
              <Text style={s.metaPillText}>{story.distance}</Text>
            </View>
            <View style={s.metaPill}>
              <Ionicons name="time" size={11} color="rgba(255,255,255,0.7)" />
              <Text style={s.metaPillText}>{story.expiresIn}</Text>
            </View>
          </View>
        </View>

        {/* Title */}
        <Text style={s.title}>{story.title}</Text>
        <Text style={s.desc} numberOfLines={2}>{story.description}</Text>

        {/* ═══ Request CTA ═══ */}
        <Animated.View style={{ transform: [{ scale: requestScale }] }}>
          {!isRequested ? (
            <TouchableOpacity onPress={handleRequest} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Knock to join">
              <View style={s.ctaOuter}>
                <BlurView intensity={35} tint="dark" style={s.ctaGlass}>
                  {/* Glass shine */}
                  <View style={s.ctaShine} pointerEvents="none" />
                  <View style={s.ctaRim} pointerEvents="none" />

                  {/* Group capacity progress bar */}
                  <View style={s.capacityBar}>
                    <View style={s.capacityTrack}>
                      <LinearGradient
                        colors={[catColor, Brand.accent]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[s.capacityFill, { width: `${fillPercent * 100}%` }]}
                      />
                    </View>
                    <Text style={s.capacityText}>
                      {filledSpots}/{totalSpots} joined
                    </Text>
                  </View>

                  <View style={s.ctaContent}>
                    <View style={s.ctaLeft}>
                      {/* Mini avatar stack */}
                      <View style={s.miniStack}>
                        {MOCK_USERS.slice(0, Math.min(filledSpots, 3)).map((u, i) => (
                          <View key={u.id} style={[s.miniAvatar, { marginLeft: i === 0 ? 0 : -7, zIndex: 3 - i }]}>
                            <View style={s.miniAvatarInner}>
                              <Text style={s.miniAvatarLetter}>{u.name[0]}</Text>
                            </View>
                          </View>
                        ))}
                        {filledSpots > 3 && (
                          <View style={[s.miniAvatar, { marginLeft: -7, zIndex: 0 }]}>
                            <View style={[s.miniAvatarInner, { backgroundColor: catColor + '60' }]}>
                              <Text style={s.miniAvatarLetter}>+{filledSpots - 3}</Text>
                            </View>
                          </View>
                        )}
                      </View>
                      <View>
                        <Text style={s.ctaSpotsLabel}>
                          {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
                        </Text>
                        <Text style={s.ctaPrice}>
                          {story.price > 0 ? `${story.price} DT` : 'Free'}
                        </Text>
                      </View>
                    </View>
                    <View style={[s.ctaRight, spotsLeft <= 2 && { backgroundColor: catColor + '40' }]}>
                      <Ionicons name="paper-plane" size={14} color="#FFF" />
                      <Text style={s.ctaBtnLabel}>
                        {spotsLeft <= 2 ? 'Hurry!' : 'Knock'}
                      </Text>
                    </View>
                  </View>

                  {/* Live join ticker */}
                  {filledSpots > 0 && (
                    <View style={s.joinTicker}>
                      <View style={s.joinDot} />
                      <Text style={s.joinText}>
                        {JOINED_NAMES[filledSpots - 1]} just joined{filledSpots > 1 ? ` · ${filledSpots} people in` : ''}
                      </Text>
                    </View>
                  )}
                </BlurView>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={s.ctaSent}>
              <View style={s.ctaSentIcon}>
                <Ionicons name="checkmark" size={15} color="#FFF" />
              </View>
              <View>
                <Text style={s.ctaSentTitle}>Knocked!</Text>
                <Text style={s.ctaSentSub}>You'll be notified when they respond</Text>
              </View>
            </View>
          )}
        </Animated.View>

        {/* ═══ Bottom Progress Bar ═══ */}
        <View style={s.bottomProgressRow}>
          {userStories.map((st, i) => (
            <View key={st.id} style={s.bottomProgressTrack}>
              {i < current && (
                <LinearGradient
                  colors={[catColor, '#FFFFFF']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={s.bottomProgressDone}
                />
              )}
              {i === current && (
                <Animated.View style={[s.bottomProgressActive, { width: progressWidth }]}>
                  <LinearGradient
                    colors={[catColor, Brand.primaryLight, '#FFFFFF']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFillObject}
                  />
                </Animated.View>
              )}
            </View>
          ))}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

// ═══════════════════════════════════════
// STYLES
// ═══════════════════════════════════════
const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  bgImage: {
    width: SW,
    height: SH,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },

  // Tap zones
  tapZones: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    zIndex: 5,
  },
  tapLeft: { flex: 1 },
  tapRight: { flex: 2 },


  // ─── Header ───
  header: {
    position: 'absolute',
    top: STATUS_H,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 30,
  },
  headerUser: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerName: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#FFF',
  },
  headerTime: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Side Actions ───
  sideActions: {
    position: 'absolute',
    right: 14,
    bottom: Platform.OS === 'ios' ? 260 : 240,
    gap: 16,
    zIndex: 20,
    alignItems: 'center',
  },
  sideBtn: {
    alignItems: 'center',
  },
  sideCount: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: '#FFF',
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  sideLabel: {
    fontSize: 9,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sideBtnBg: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  // ─── Quick Reactions ───
  reactionsRow: {
    position: 'absolute',
    left: 16,
    bottom: Platform.OS === 'ios' ? 260 : 240,
    flexDirection: 'row',
    gap: 8,
    zIndex: 20,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  reactionCount: {
    fontSize: 12,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.7)',
  },

  // ─── Group Capacity ───
  capacityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 10,
  },
  capacityTrack: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  capacityFill: {
    height: '100%',
    borderRadius: 2,
  },
  capacityText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 0.3,
  },

  // ─── Join Ticker ───
  joinTicker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 10,
    paddingTop: 4,
  },
  joinDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3D9970',
  },
  joinText: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.45)',
  },

  // ─── Bottom ───
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    zIndex: 20,
  },

  // Story meta
  storyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  catText: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: '#FFF',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  metaPills: {
    flexDirection: 'row',
    gap: 6,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaPillText: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.65)',
  },

  // Title + desc
  title: {
    fontSize: 24,
    fontFamily: Font.displayBold,
    color: '#FFF',
    lineHeight: 30,
    letterSpacing: -0.3,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
    marginBottom: 4,
  },
  desc: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.7)',
    lineHeight: 19,
    marginBottom: 14,
  },

  // ─── CTA ───
  ctaOuter: {
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  ctaGlass: {
    borderRadius: 22,
    overflow: 'hidden',
  },
  ctaShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  ctaRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  ctaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  ctaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniStack: {
    flexDirection: 'row',
  },
  miniAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.25)',
    overflow: 'hidden',
  },
  miniAvatarInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  miniAvatarLetter: {
    fontSize: 10,
    fontFamily: Font.bold,
    color: '#FFF',
  },
  ctaSpotsLabel: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: '#FFF',
  },
  ctaPrice: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 1,
  },
  ctaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  ctaBtnLabel: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: '#FFF',
  },

  // Sent state
  ctaSent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
    backgroundColor: 'rgba(61,153,112,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(61,153,112,0.3)',
    marginBottom: 12,
  },
  ctaSentIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Brand.success,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaSentTitle: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: Brand.success,
  },
  ctaSentSub: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 1,
  },

  // ─── Bottom Progress ───
  bottomProgressRow: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 4,
  },
  bottomProgressTrack: {
    flex: 1,
    height: 3.5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  bottomProgressDone: {
    height: '100%',
    width: '100%',
    borderRadius: 4,
  },
  bottomProgressActive: {
    height: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
});

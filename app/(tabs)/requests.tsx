import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { FlashList } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInUp,
  LinearTransition,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import ConfettiCannon from 'react-native-confetti-cannon';
import LottieView from 'lottie-react-native';
import { MOCK_REQUESTS } from '../../constants/mockData';
import { Brand, Font, Shadows, BorderRadius, Spacing } from '../../constants/theme';
import { RequestService } from '../../services/requests';
import { useRequests } from '../../hooks/useSupabase';
import { Soul } from '../../services/soul';
import BrandAvatar from '../../components/ui/BrandAvatar';
import { showToast } from '../../components/ui/Toast';
import { Animations } from '../../components/ui/LottieAnimations';
import { ConfettiBurst } from '../../components/ui/ConfettiCelebration';
import SwipeAction from '../../components/ui/SwipeAction';
import ShimmerBorder from '../../components/ui/ShimmerBorder';

type RequestStatus = 'pending' | 'accepted' | 'declined' | 'completed';

interface RequestItem {
  id: string;
  storyId: string;
  userId: string;
  userName: string;
  userScore: number;
  userBio?: string;
  userInterests?: string[];
  message: string;
  time: string;
  status: RequestStatus;
  storyTitle: string;
  category?: string;
  seenAt?: string | null;
  replyTime?: number | null; // avg minutes
}

function formatTimeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const STATUS_H = Platform.OS === 'ios' ? 54 : 38;
const { width: SCREEN_W } = Dimensions.get('window');
const TAB_SPRING = { damping: 20, stiffness: 170, mass: 0.5 };
const CONTENT_SPRING = { damping: 22, stiffness: 150, mass: 0.6 };

export default function RequestsScreen() {
  const router = useRouter();
  const [showAcceptAnim, setShowAcceptAnim] = useState(false);
  const [activeTab, setActiveTab] = useState<'incoming' | 'sent'>('incoming');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [incomingRequests, setIncomingRequests] = useState<RequestItem[]>(
    MOCK_REQUESTS.incoming.map(r => ({ ...r }))
  );
  const [sentRequests, setSentRequests] = useState<RequestItem[]>(
    MOCK_REQUESTS.sent.map(r => ({ ...r }))
  );

  // Fetch real requests from Supabase
  const { incoming: supaIncoming, sent: supaSent, loading: reqLoading } = useRequests();

  useEffect(() => {
    if (supaIncoming.length > 0) {
      setIncomingRequests(supaIncoming.map((r: any) => ({
        id: r.id,
        storyId: r.story_id,
        userId: r.requester_id,
        userName: r.profiles?.name || 'User',
        userScore: Number(r.profiles?.score) || 0,
        userBio: r.profiles?.bio || '',
        userInterests: r.profiles?.interests || [],
        message: r.message || '',
        time: formatTimeAgo(r.created_at),
        status: r.status,
        storyTitle: r.stories?.title || 'Story',
        category: r.stories?.category || 'hangout',
        seenAt: r.seen_at,
      })));
      // Mark unseen requests as seen
      const unseenIds = supaIncoming
        .filter((r: any) => !r.seen_at && r.status === 'pending')
        .map((r: any) => r.id);
      if (unseenIds.length > 0) {
        RequestService.markAsSeen(unseenIds).catch(() => {});
      }
    }
    if (supaSent.length > 0) {
      setSentRequests(supaSent.map((r: any) => ({
        id: r.id,
        storyId: r.story_id,
        userId: r.requester_id,
        userName: r.profiles?.name || 'User',
        userScore: Number(r.profiles?.score) || 0,
        message: r.message || '',
        time: formatTimeAgo(r.created_at),
        status: r.status,
        storyTitle: r.stories?.title || 'Story',
        category: r.stories?.category || 'hangout',
        seenAt: r.seen_at,
      })));
    }
  }, [supaIncoming, supaSent]);

  const incomingCount = incomingRequests.filter(r => r.status === 'pending').length;

  // ── Animated shared values ──
  const tabProgress = useSharedValue(0); // 0 = incoming, 1 = sent

  const switchTab = useCallback((tab: 'incoming' | 'sent') => {
    const target = tab === 'incoming' ? 0 : 1;
    setActiveTab(tab);
    tabProgress.value = withSpring(target, TAB_SPRING);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // ── Sliding pill ──
  const pillWidth = (SCREEN_W - Spacing.screen * 2 - 8) / 2;
  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabProgress.value * pillWidth }],
  }));

  // ── Content slide ──
  const incomingStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring(-tabProgress.value * SCREEN_W, CONTENT_SPRING) }],
    opacity: withSpring(tabProgress.value === 0 ? 1 : 0.3, CONTENT_SPRING),
  }));
  const sentStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: withSpring((1 - tabProgress.value) * SCREEN_W, CONTENT_SPRING) }],
    opacity: withSpring(tabProgress.value === 1 ? 1 : 0.3, CONTENT_SPRING),
  }));

  const handleAccept = async (id: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Optimistic UI update
    setIncomingRequests(prev =>
      prev.map(r => (r.id === id ? { ...r, status: 'accepted' as RequestStatus } : r))
    );
    setShowAcceptAnim(true);
    setTimeout(() => setShowAcceptAnim(false), 3000);
    Soul.hapticCelebrate();
    showToast('Door Opened!', Soul.copy.requestAccepted());
    try {
      await RequestService.updateRequestStatus(id, 'accepted');
    } catch {
      // Revert on failure
      setIncomingRequests(prev =>
        prev.map(r => (r.id === id ? { ...r, status: 'pending' as RequestStatus } : r))
      );
      showToast('Failed to Open', 'Please try again', 'error');
    }
  };

  const handleDecline = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIncomingRequests(prev =>
      prev.map(r => (r.id === id ? { ...r, status: 'declined' as RequestStatus } : r))
    );
    showToast('Passed', Soul.copy.requestDeclined(), 'info');
    try {
      await RequestService.updateRequestStatus(id, 'declined');
    } catch {
      setIncomingRequests(prev =>
        prev.map(r => (r.id === id ? { ...r, status: 'pending' as RequestStatus } : r))
      );
      showToast('Failed to decline', 'Please try again', 'error');
    }
  };

  const handleCancelKnock = async (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSentRequests(prev => prev.filter(r => r.id !== id));
    showToast('Knock cancelled', 'done');
    try {
      await RequestService.cancelRequest(id);
    } catch {
      showToast('Failed to cancel', 'error');
    }
  };

  const getStatusBadge = (status: RequestStatus) => {
    switch (status) {
      case 'pending':
        return { label: 'Knocking', bg: 'rgba(200,148,42,0.2)', color: Brand.accentLight };
      case 'accepted':
        return { label: 'Opened', bg: 'rgba(61,153,112,0.15)', color: Brand.success };
      case 'declined':
        return { label: 'Passed', bg: 'rgba(200,60,80,0.15)', color: Brand.error };
      case 'completed':
        return { label: 'Completed', bg: 'rgba(255,152,0,0.15)', color: '#FF9800' };
      default:
        return { label: 'Unknown', bg: 'rgba(150,150,150,0.15)', color: 'rgba(255,255,255,0.4)' };
    }
  };

  const renderIncomingCard = (req: RequestItem, index: number) => {
    const isResolved = req.status !== 'pending';
    const isPending = req.status === 'pending';
    const isFirst = index === 0;

    const cardContent = (
      <Animated.View
        key={req.id}
        entering={FadeInUp.delay(index * 60).duration(400).springify().damping(18).stiffness(140)}
        layout={LinearTransition.springify().damping(16).stiffness(120)}
        style={[styles.requestCard, isResolved && styles.requestCardResolved, isFirst && isPending && { marginBottom: 0 }]}
      >
        <View style={styles.cardAccent} />
        <TouchableOpacity
          style={styles.cardHeader}
          activeOpacity={0.7}
          onPress={() => setExpandedId(expandedId === req.id ? null : req.id)}
        >
          <View style={styles.userInfo}>
            <BrandAvatar name={req.userName} size={40} />
            <View style={styles.userMeta}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{req.userName}</Text>
                <View style={styles.scoreRow}>
                  <Ionicons name="star" size={13} color={Brand.accent} />
                  <Text style={styles.scoreText}>{req.userScore}</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.expandHint}>
            <Text style={styles.timeText}>{req.time}</Text>
            <Ionicons
              name={expandedId === req.id ? 'chevron-up' : 'chevron-down'}
              size={14}
              color="rgba(255,255,255,0.4)"
            />
          </View>
        </TouchableOpacity>

        {/* Expandable mini-profile */}
        {expandedId === req.id && (
          <Animated.View
            entering={FadeInUp.duration(250).springify().damping(20)}
            style={styles.miniProfile}
          >
            {req.userBio ? (
              <Text style={styles.miniProfileBio} numberOfLines={2}>{req.userBio}</Text>
            ) : null}
            {req.userInterests && req.userInterests.length > 0 && (
              <View style={styles.miniProfileTags}>
                {req.userInterests.slice(0, 4).map((interest, i) => (
                  <View key={i} style={styles.miniProfileTag}>
                    <Text style={styles.miniProfileTagText}>{interest}</Text>
                  </View>
                ))}
              </View>
            )}
            <TouchableOpacity
              style={styles.viewFullProfileBtn}
              onPress={() => router.push(`/user-profile?userId=${req.userId}`)}
              activeOpacity={0.7}
            >
              <Text style={styles.viewFullProfileText}>View full profile</Text>
              <Ionicons name="arrow-forward" size={12} color={Brand.primary} />
            </TouchableOpacity>
          </Animated.View>
        )}

        <Text style={styles.joinText}>
          wants to join: <Text style={styles.storyTitleText}>{req.storyTitle}</Text>
        </Text>

        <View style={styles.messageCard}>
          <Text style={styles.messageText}>"{req.message}"</Text>
        </View>

        {isPending ? (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.declineBtn}
              onPress={() => handleDecline(req.id)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="Decline request"
            >
              <Ionicons name="close" size={18} color={Brand.error} />
              <Text style={styles.declineBtnText}>Pass</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={() => handleAccept(req.id)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="Accept request"
            >
              <Ionicons name="checkmark" size={18} color="#FFF" />
              <Text style={styles.acceptBtnText}>Open</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Animated.View entering={FadeInUp.duration(300).springify()}>
            {req.status === 'accepted' ? (
              <View style={styles.acceptedRow}>
                <View style={styles.acceptedBadge}>
                  <Ionicons name="checkmark-circle" size={20} color={Brand.success} />
                  <Text style={styles.acceptedText}>Opened</Text>
                </View>
                <TouchableOpacity
                  style={styles.chatBtn}
                  onPress={() =>
                    router.push(`/chat?userId=${req.userId}&userName=${req.userName}&requestId=${req.id}&storyId=${req.storyId}&storyTitle=${req.storyTitle}&category=${req.category || 'hangout'}`)
                  }
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel="Chat with user"
                >
                  <Ionicons name="chatbubble" size={14} color="#FFF" />
                  <Text style={styles.chatBtnText}>Link</Text>
                </TouchableOpacity>
              </View>
            ) : req.status === 'completed' ? (
              <View style={styles.acceptedRow}>
                <View style={[styles.acceptedBadge, { backgroundColor: 'rgba(255,152,0,0.15)' }]}>
                  <Text style={{ fontSize: 16 }}>🔥</Text>
                  <Text style={[styles.acceptedText, { color: '#FF9800' }]}>Completed</Text>
                </View>
                <TouchableOpacity
                  style={[styles.chatBtn, { backgroundColor: '#F4511E' }]}
                  onPress={() =>
                    router.push({
                      pathname: '/review' as any,
                      params: {
                        requestId: req.id,
                        revieweeId: req.userId,
                        revieweeName: req.userName,
                        storyId: req.storyId || '',
                        category: req.category || 'hangout',
                        storyTitle: req.storyTitle,
                      },
                    })
                  }
                  activeOpacity={0.85}
                >
                  <Text style={{ fontSize: 14 }}>🔥</Text>
                  <Text style={styles.chatBtnText}>Review</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.declinedBadge}>
                <Ionicons name="close-circle" size={20} color="rgba(255,255,255,0.3)" />
                <Text style={styles.declinedText}>Passed</Text>
              </View>
            )}
          </Animated.View>
        )}
      </Animated.View>
    );

    // Wrap pending incoming cards with SwipeAction for swipe-to-accept/decline
    let wrappedCard = isPending ? (
      <SwipeAction
        onAccept={() => handleAccept(req.id)}
        onDecline={() => handleDecline(req.id)}
      >
        {cardContent}
      </SwipeAction>
    ) : (
      cardContent
    );

    // Wrap the first card with ShimmerBorder for a premium glow effect
    if (isFirst && isPending) {
      wrappedCard = (
        <ShimmerBorder style={{ marginBottom: 16 }}>
          {wrappedCard}
        </ShimmerBorder>
      );
    }

    return wrappedCard;
  };

  const renderSentCard = (req: RequestItem, index: number) => {
    const badge = getStatusBadge(req.status);
    return (
      <Animated.View
        key={req.id}
        entering={FadeInUp.delay(index * 60).duration(400).springify().damping(18).stiffness(140)}
        layout={LinearTransition.springify().damping(16).stiffness(120)}
        style={[styles.requestCard, req.status === 'declined' && styles.requestCardResolved]}
      >
        <View style={styles.cardAccent} />
        <View style={styles.cardHeader}>
          <View style={styles.userInfo}>
            <BrandAvatar name={req.userName} size={40} />
            <View style={styles.userMeta}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{req.userName}</Text>
                <View style={styles.scoreRow}>
                  <Ionicons name="star" size={13} color={Brand.accent} />
                  <Text style={styles.scoreText}>{req.userScore}</Text>
                </View>
              </View>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusBadgeText, { color: badge.color }]}>{badge.label}</Text>
          </View>
        </View>

        <Text style={styles.joinText}>
          You requested to join: <Text style={styles.storyTitleText}>{req.storyTitle}</Text>
        </Text>

        <View style={styles.messageCard}>
          <Text style={styles.messageText}>"{req.message}"</Text>
        </View>

        <View style={styles.sentFooter}>
          <View style={styles.sentFooterLeft}>
            <Text style={styles.timeText}>{req.time}</Text>
            {req.status === 'pending' && req.seenAt && (
              <View style={styles.seenBadge}>
                <Ionicons name="eye" size={11} color={Brand.success} />
                <Text style={styles.seenText}>Seen</Text>
              </View>
            )}
            {req.status === 'pending' && !req.seenAt && (
              <View style={styles.seenBadge}>
                <Ionicons name="time-outline" size={11} color="rgba(255,255,255,0.4)" />
                <Text style={[styles.seenText, { color: 'rgba(255,255,255,0.4)' }]}>Waiting</Text>
              </View>
            )}
          </View>
          <View style={styles.sentFooterRight}>
            {req.status === 'pending' && (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => handleCancelKnock(req.id)}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
            {req.status === 'accepted' && (
              <TouchableOpacity
                style={styles.chatBtn}
                onPress={() =>
                  router.push(`/chat?userId=${req.userId}&userName=${req.userName}&requestId=${req.id}&storyId=${req.storyId}&storyTitle=${req.storyTitle}&category=${req.category || 'hangout'}`)
                }
                activeOpacity={0.85}
              >
                <Ionicons name="chatbubble-outline" size={14} color="#FFF" />
                <Text style={styles.chatBtnText}>Link</Text>
              </TouchableOpacity>
            )}
            {req.status === 'completed' && (
              <TouchableOpacity
                style={[styles.chatBtn, { backgroundColor: '#F4511E' }]}
                onPress={() =>
                  router.push({
                    pathname: '/review' as any,
                    params: {
                      requestId: req.id,
                      revieweeId: req.userId,
                      revieweeName: req.userName,
                      storyId: req.storyId || '',
                      category: req.category || 'hangout',
                      storyTitle: req.storyTitle,
                    },
                  })
                }
                activeOpacity={0.85}
              >
                <Text style={{ fontSize: 14 }}>🔥</Text>
                <Text style={styles.chatBtnText}>Review</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Animated.View>
    );
  };

  const renderEmptyState = (type: 'incoming' | 'sent') => (
    <View style={styles.emptyState}>
      <LottieView
        source={type === 'incoming' ? Animations.emptyRequests : Animations.emptyNotifications}
        autoPlay
        loop
        style={{ width: 200, height: 200 }}
      />
      <Text style={styles.emptyTitle}>
        {type === 'incoming' ? 'No Knocks yet' : 'No Knocks sent'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {type === 'incoming'
          ? "When someone wants to join your stories, you'll see their requests here"
          : 'Your requests to join other stories will appear here'}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* ── Branded background image ── */}
      <Image
        source={require('@/assets/images/bg-branded.jpeg')}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        pointerEvents="none"
      />
      <LinearGradient
        colors={['rgba(42,21,32,0.85)', 'rgba(42,21,32,0.8)', 'rgba(42,21,32,0.9)']}
        locations={[0, 0.5, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      <ConfettiBurst trigger={showAcceptAnim} count={120} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Knocks</Text>

        {/* Pill tab bar */}
        <View style={styles.tabContainer}>
          <Animated.View style={[styles.tabPill, pillStyle]} />

          <TouchableOpacity
            style={styles.tab}
            onPress={() => switchTab('incoming')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Incoming knocks tab"
          >
            <View style={styles.tabContent}>
              <Text style={[styles.tabText, activeTab === 'incoming' && styles.tabTextActive]}>
                Incoming
              </Text>
              {incomingCount > 0 && (
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>{incomingCount}</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.tab}
            onPress={() => switchTab('sent')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Sent knocks tab"
          >
            <Text style={[styles.tabText, activeTab === 'sent' && styles.tabTextActive]}>
              Sent
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Content area — two pages layered, animated translateX */}
      <View style={styles.contentWrapper}>
        {/* Incoming page */}
        <Animated.View style={[styles.pageAbsolute, incomingStyle]} pointerEvents={activeTab === 'incoming' ? 'auto' : 'none'}>
          <FlashList
            data={incomingRequests}
            renderItem={({ item, index }) => renderIncomingCard(item, index)}

            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.contentInner}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={renderEmptyState('incoming')}
          />
        </Animated.View>

        {/* Sent page */}
        <Animated.View style={[styles.pageAbsolute, sentStyle]} pointerEvents={activeTab === 'sent' ? 'auto' : 'none'}>
          <FlashList
            data={sentRequests}
            renderItem={({ item, index }) => renderSentCard(item, index)}

            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.contentInner}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={renderEmptyState('sent')}
          />
        </Animated.View>
      </View>

      {/* Bottom fade above tab bar */}
      <LinearGradient
        colors={['transparent', 'rgba(42,21,32,0.85)', '#2A1520']}
        style={styles.bottomFade}
        pointerEvents="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2A1520',
  },
  // ── Expandable mini-profile ──
  expandHint: {
    alignItems: 'flex-end',
    gap: 2,
  },
  miniProfile: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  miniProfileBio: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 8,
    lineHeight: 18,
  },
  miniProfileTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  miniProfileTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(140,47,70,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(140,47,70,0.25)',
  },
  miniProfileTagText: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: Brand.primaryLight,
  },
  viewFullProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewFullProfileText: {
    fontSize: 12,
    fontFamily: Font.semibold,
    color: Brand.primaryLight,
  },
  // ── Seen + Cancel ──
  seenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  seenText: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: Brand.success,
  },
  sentFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sentFooterRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  cancelBtnText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.4)',
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    zIndex: 10,
  },

  // ── Header ──
  header: {
    paddingTop: STATUS_H,
    paddingHorizontal: Spacing.screen,
    paddingBottom: 12,
    zIndex: 2,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 20,
    textAlign: 'center',
  },

  // ── Tab bar: pill toggle ──
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    padding: 4,
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tabPill: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: '50%',
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: BorderRadius.full,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: BorderRadius.full,
    zIndex: 1,
  },
  tabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tabText: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontFamily: Font.bold,
  },
  countBadge: {
    backgroundColor: Brand.primary,
    borderRadius: BorderRadius.full,
    minWidth: 20,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  countBadgeText: {
    fontSize: 10,
    color: '#FFF',
    fontFamily: Font.bold,
  },

  // ── Content pages ──
  contentWrapper: {
    flex: 1,
    overflow: 'hidden',
  },
  pageAbsolute: {
    ...StyleSheet.absoluteFillObject,
  },
  contentInner: {
    padding: Spacing.screen,
    paddingBottom: 120,
  },

  // ── Cards ──
  requestCard: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.card,
    padding: 20,
    paddingTop: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    marginBottom: 16,
  },
  requestCardResolved: {
    opacity: 0.5,
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 3,
    backgroundColor: Brand.primaryLight,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    opacity: 0.5,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  userMeta: {
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: '#FFFFFF',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(200,148,42,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  scoreText: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: Brand.accentLight,
  },
  timeText: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.35)',
  },
  joinText: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 8,
  },
  storyTitleText: {
    fontFamily: Font.semibold,
    color: Brand.accentLight,
  },
  messageCard: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: BorderRadius.nested(BorderRadius.card, 20),
    padding: 14,
    paddingLeft: 16,
    marginBottom: 18,
    borderLeftWidth: 3,
    borderLeftColor: Brand.primaryLight,
  },
  messageText: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.5)',
    fontStyle: 'italic',
    lineHeight: 21,
  },

  // ── Actions ──
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  declineBtn: {
    flex: 1,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(200,60,80,0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(200,60,80,0.2)',
    gap: 6,
  },
  declineBtnText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: Brand.error,
  },
  acceptBtn: {
    flex: 1.4,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.success,
    gap: 6,
    ...Shadows.colored(Brand.success),
  },
  acceptBtnText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#FFF',
  },
  acceptedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  acceptedBadge: {
    flex: 1,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(61,153,112,0.15)',
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(61,153,112,0.2)',
  },
  acceptedText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: Brand.success,
  },
  declinedBadge: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  declinedText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.3)',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  statusBadgeText: {
    fontSize: 11,
    fontFamily: Font.bold,
    letterSpacing: 0.3,
  },
  sentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.primary,
    ...Shadows.colored(Brand.primary),
  },
  chatBtnText: {
    fontSize: 13,
    fontFamily: Font.bold,
    color: '#FFF',
  },

  // ── Empty ──
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    lineHeight: 22,
  },
});

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Platform,
  Keyboard,
  ScrollView,
  Alert,
  Dimensions,
  Pressable,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
// TODO: Switch to react-native-keyboard-controller in dev build
// import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { KeyboardAvoidingView } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withRepeat,
  withSequence,
  interpolate,
  Extrapolation,
  FadeInDown,
  FadeInUp,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { MotiView } from 'moti';
import { Brand, Shadows, Font, BorderRadius, Spacing, Springs } from '../constants/theme';
import { showToast } from '../components/ui/Toast';
import { ReviewService } from '../services/reviews';
import ConfettiCannon from 'react-native-confetti-cannon';
import { MOCK_MESSAGES } from '../constants/mockData';
import { ChatService } from '../services/chat';
import { SmartChat } from '../services/smart-chat';
import { useMessages } from '../hooks/useSupabase';
import { supabase } from '../lib/supabase';
import GlassNavbar, { GLASS_NAVBAR_HEIGHT } from '../components/ui/GlassNavbar';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ─── Dark-theme palette for chat ───────────────────────────────────────────
const DARK_BG       = '#2A1520';
const DARK_SURFACE  = 'rgba(255,255,255,0.07)';
const DARK_BORDER   = 'rgba(255,255,255,0.10)';
const DARK_INPUT_BG = 'rgba(255,255,255,0.06)';
const TEXT_PRIMARY  = '#FFFFFF';
const TEXT_SEC      = 'rgba(255,255,255,0.60)';
const TEXT_MUTED    = 'rgba(255,255,255,0.35)';

// ─── Skeleton placeholder ──────────────────────────────────────────────────
function MessageSkeleton() {
  return (
    <View style={{ gap: 14, paddingHorizontal: 20, paddingTop: 12 }}>
      {[false, true, false, true, false].map((isMe, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: i * 80, type: 'timing', duration: 300 }}
          style={[
            skStyles.skRow,
            isMe ? skStyles.skRight : skStyles.skLeft,
          ]}
        >
          {!isMe && <View style={skStyles.skAvatar} />}
          <View
            style={[
              skStyles.skBubble,
              { width: isMe ? SCREEN_W * 0.45 : SCREEN_W * 0.6 },
            ]}
          />
        </MotiView>
      ))}
    </View>
  );
}

const skStyles = StyleSheet.create({
  skRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  skLeft: { justifyContent: 'flex-start' },
  skRight: { justifyContent: 'flex-end' },
  skAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  skBubble: {
    height: 44, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
});

// ─── Pulsing online dot ────────────────────────────────────────────────────
function OnlinePulse() {
  return (
    <View style={pulse.wrapper}>
      <MotiView
        from={{ scale: 1, opacity: 0.6 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ loop: true, type: 'timing', duration: 1400, repeatReverse: false }}
        style={pulse.ring}
      />
      <View style={pulse.dot} />
    </View>
  );
}

const pulse = StyleSheet.create({
  wrapper: { position: 'absolute', bottom: 0, right: 0, width: 13, height: 13, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 13, height: 13, borderRadius: 7, backgroundColor: Brand.success },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Brand.success, borderWidth: 2, borderColor: DARK_BG },
});

// ─── Typing indicator dots ─────────────────────────────────────────────────
function TypingDots() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      {[0, 1, 2].map(i => (
        <MotiView
          key={i}
          from={{ translateY: 0 }}
          animate={{ translateY: -4 }}
          transition={{
            loop: true,
            type: 'timing',
            duration: 420,
            delay: i * 140,
            repeatReverse: true,
          }}
          style={typingDot.dot}
        />
      ))}
    </View>
  );
}

const typingDot = StyleSheet.create({
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: Brand.primaryLight },
});

// ─── Main component ────────────────────────────────────────────────────────
export default function ChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    userId: string;
    userName: string;
    conversationId?: string;
    storyTitle?: string;
    requestId?: string;
    storyId?: string;
    category?: string;
  }>();

  const [messageText, setMessageText] = useState('');
  const [isTyping, setIsTyping]         = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);

  const listRef       = useRef<FlatList<any>>(null);
  const confettiRef   = useRef<any>(null);
  const inputRef      = useRef<TextInput>(null);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [dealStatus, setDealStatus]       = useState<'active' | 'completing' | 'completed'>('active');

  // Reanimated shared values
  const scrollY       = useSharedValue(0);
  const sendScale     = useSharedValue(1);
  const inputGlow     = useSharedValue(0);
  const bannerPulse   = useSharedValue(1);
  const bannerShift   = useSharedValue(0);
  const attachAngle   = useSharedValue(0);

  const conversationId = params.conversationId || null;
  const userName       = params.userName || 'User';

  // ── Auth ──────────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id);
    });
  }, []);

  // ── Skeleton dismiss ──────────────────────────────────────────────────
  useEffect(() => {
    const t = setTimeout(() => setShowSkeleton(false), 800);
    return () => clearTimeout(t);
  }, []);

  // ── Deal banner breathing animation ──────────────────────────────────
  useEffect(() => {
    if (!params.requestId || dealStatus !== 'active') return;
    bannerPulse.value = withRepeat(
      withSequence(
        withTiming(1.015, { duration: 1400 }),
        withTiming(1,     { duration: 1400 }),
      ),
      -1,
      false,
    );
    bannerShift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400 }),
        withTiming(0, { duration: 1400 }),
      ),
      -1,
      false,
    );
  }, [params.requestId, dealStatus]);

  // ── Input glow on focus ──────────────────────────────────────────────
  const handleInputFocus = () => {
    setInputFocused(true);
    inputGlow.value = withTiming(1, { duration: 250 });
  };
  const handleInputBlur = () => {
    setInputFocused(false);
    inputGlow.value = withTiming(0, { duration: 250 });
  };

  // ── Supabase / mock messages ──────────────────────────────────────────
  const { messages: supaMessages, setMessages: setSupaMessages } = useMessages(conversationId);
  const [mockMessages, setMockMessages] = useState(MOCK_MESSAGES);

  const messages = conversationId
    ? supaMessages.map(m => ({
        id:       m.id,
        senderId: m.sender_id,
        text:     m.text,
        isMe:     m.sender_id === currentUserId,
        time:     new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))
    : mockMessages;

  // ── Send ──────────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!messageText.trim()) return;
    const text = messageText.trim();
    setMessageText('');
    Keyboard.dismiss();
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    // Send button scale bounce
    sendScale.value = withSequence(
      withSpring(0.82, { damping: 10, stiffness: 300 }),
      withSpring(1,    Springs.button),
    );

    if (conversationId) {
      try {
        await ChatService.sendMessage(conversationId, text);
      } catch {
        showToast('Message failed to send', 'error');
      }
    } else {
      const newMsg = {
        id:       `m${Date.now()}`,
        senderId: 'me',
        text,
        isMe:     true,
        time:     new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMockMessages(prev => [...prev, newMsg]);
    }

    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  // ── Attach button spin ────────────────────────────────────────────────
  const handleAttach = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    attachAngle.value = withSequence(
      withSpring(45,  { damping: 10, stiffness: 200 }),
      withTiming(45,  { duration: 600 }),
      withSpring(0,   Springs.button),
    );
    showToast('Attachments coming soon', 'done');
  };

  // ── Scroll handler ────────────────────────────────────────────────────
  const scrollHandler = useAnimatedScrollHandler(e => {
    scrollY.value = e.contentOffset.y;
  });

  // ── Animated styles ───────────────────────────────────────────────────
  const sendBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: sendScale.value }],
  }));

  const inputWrapStyle = useAnimatedStyle(() => ({
    borderColor: `rgba(228,87,78,${interpolate(inputGlow.value, [0,1], [0.1, 0.55], Extrapolation.CLAMP)})`,
    shadowOpacity: interpolate(inputGlow.value, [0,1], [0, 0.22], Extrapolation.CLAMP),
  }));

  const dealBannerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bannerPulse.value }],
    shadowOpacity: interpolate(bannerShift.value, [0,1], [0.12, 0.30], Extrapolation.CLAMP),
  }));

  const attachBtnStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${attachAngle.value}deg` }],
  }));

  // ─────────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Dark background with subtle radial warmth */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <LinearGradient
          colors={['#3D1828', '#2A1520', '#1E0E18', '#2A1520']}
          locations={[0, 0.3, 0.65, 1]}
          style={StyleSheet.absoluteFill}
        />
        {/* Warm glow blob top-right */}
        <View style={styles.glowBlobTR} pointerEvents="none" />
        {/* Soft glow blob bottom-left */}
        <View style={styles.glowBlobBL} pointerEvents="none" />
      </View>

      {/* Confetti for deal completion */}
      <ConfettiCannon
        ref={confettiRef}
        count={120}
        origin={{ x: SCREEN_W / 2, y: -20 }}
        autoStart={false}
        fadeOut
        colors={[Brand.primary, Brand.accent, Brand.pink, '#FF9800', Brand.success, '#FFFFFF']}
      />

      {/* ── Glass Navbar header ─────────────────────────────────────────── */}
      <GlassNavbar scrollY={scrollY} dark>
        {/* Back button */}
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <View style={styles.backBtnInner}>
            <Ionicons name="chevron-back" size={20} color={TEXT_PRIMARY} />
          </View>
        </TouchableOpacity>

        {/* User info */}
        <TouchableOpacity
          style={styles.headerUserInfo}
          activeOpacity={0.8}
          onPress={() =>
            router.push({
              pathname: '/user-profile' as any,
              params: { userId: params.userId, userName },
            })
          }
        >
          {/* Avatar */}
          <View style={styles.avatarWrapper}>
            <LinearGradient
              colors={Brand.gradient}
              style={styles.headerAvatar}
            >
              <Text style={styles.headerAvatarText}>{userName.charAt(0).toUpperCase()}</Text>
            </LinearGradient>
            <OnlinePulse />
          </View>

          {/* Name + status/typing */}
          <View style={styles.headerMeta}>
            <Text style={styles.headerName} numberOfLines={1}>{userName}</Text>
            {isTyping ? (
              <View style={styles.typingRow}>
                <TypingDots />
                <Text style={styles.typingLabel}>  typing</Text>
              </View>
            ) : (
              <Text style={styles.headerStatus}>Online</Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Action buttons */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            activeOpacity={0.7}
            onPress={() => showToast('Calls coming soon', 'done')}
          >
            <Ionicons name="call-outline" size={20} color={TEXT_PRIMARY} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            activeOpacity={0.7}
            onPress={() => showToast('Video coming soon', 'done')}
          >
            <Ionicons name="videocam-outline" size={20} color={TEXT_PRIMARY} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconBtn}
            activeOpacity={0.7}
            onPress={() =>
              Alert.alert('Options', '', [
                { text: 'Report',  style: 'destructive' },
                { text: 'Block',   style: 'destructive' },
                { text: 'Cancel',  style: 'cancel' },
              ])
            }
          >
            <Ionicons name="ellipsis-vertical" size={20} color={TEXT_PRIMARY} />
          </TouchableOpacity>
        </View>
      </GlassNavbar>

      {/* ── Context banner ─────────────────────────────────────────────── */}
      {params.storyTitle ? (
        <Animated.View
          entering={FadeInDown.duration(300).delay(200)}
          style={styles.contextBanner}
        >
          <LinearGradient
            colors={[`${Brand.primary}22`, `${Brand.pink}18`]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.contextBannerGradient}
          >
            <View style={styles.contextIconDot} />
            <Text style={styles.contextText} numberOfLines={1}>
              {params.storyTitle}
            </Text>
          </LinearGradient>
        </Animated.View>
      ) : null}

      {/* ── Messages ───────────────────────────────────────────────────── */}
      {showSkeleton ? (
        <View style={[styles.messagesFlex, { paddingTop: GLASS_NAVBAR_HEIGHT + (params.storyTitle ? 44 : 0) }]}>
          <MessageSkeleton />
        </View>
      ) : (
        <Animated.FlatList
          ref={listRef as any}
          data={messages}
          keyExtractor={(item: any) => item.id}
          showsVerticalScrollIndicator={false}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          contentContainerStyle={[
            styles.messagesContent,
            { paddingTop: GLASS_NAVBAR_HEIGHT + (params.storyTitle ? 44 : 0) + 12 },
          ]}
          onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item: msg, index }: { item: any; index: number }) => {
            const isMe = msg.isMe;
            const showAvatar = !isMe && (index === 0 || messages[index - 1]?.isMe);
            const isConsecutive = index > 0 && messages[index - 1]?.isMe === isMe;

            return (
              <MotiView
                from={{ opacity: 0, translateY: 18 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'spring', ...Springs.gentle, delay: Math.min(index * 30, 300) }}
                style={[
                  styles.messageGroup,
                  isMe ? styles.messageGroupSent : styles.messageGroupReceived,
                  isConsecutive && styles.messageGroupConsecutive,
                ]}
              >
                <Pressable
                  onLongPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Alert.alert('Message', msg.text, [
                      { text: 'Copy',   onPress: () => {} },
                      { text: 'Cancel', style: 'cancel' },
                    ]);
                  }}
                  style={[
                    styles.messageRow,
                    isMe ? styles.messageRowSent : styles.messageRowReceived,
                  ]}
                >
                  {/* Avatar for received messages */}
                  {!isMe && (
                    <View style={[styles.msgAvatar, !showAvatar && styles.msgAvatarHidden]}>
                      <LinearGradient colors={Brand.gradient} style={styles.msgAvatarGradient}>
                        <Text style={styles.msgAvatarText}>{userName.charAt(0).toUpperCase()}</Text>
                      </LinearGradient>
                    </View>
                  )}

                  <View style={styles.bubbleCol}>
                    {isMe ? (
                      /* Sent bubble — gradient */
                      <LinearGradient
                        colors={['#F27C73', Brand.primary, Brand.primaryDark] as any}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[styles.sentBubble, Shadows.colored(Brand.primary)]}
                      >
                        {/* Inner shine */}
                        <LinearGradient
                          colors={['rgba(255,255,255,0.18)', 'transparent']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 0, y: 1 }}
                          style={StyleSheet.absoluteFill}
                          pointerEvents="none"
                        />
                        <Text style={styles.sentText}>{msg.text}</Text>
                      </LinearGradient>
                    ) : (
                      /* Received bubble — glass-morphism */
                      <View style={styles.receivedBubble}>
                        <Text style={styles.receivedText}>{msg.text}</Text>
                      </View>
                    )}

                    {/* Timestamp + read receipt */}
                    <View style={[styles.timestampRow, isMe && styles.timestampRowSent]}>
                      <Text style={styles.timestamp}>{msg.time}</Text>
                      {isMe && (
                        <Ionicons name="checkmark-done" size={13} color={`${Brand.primaryLight}CC`} />
                      )}
                    </View>
                  </View>
                </Pressable>
              </MotiView>
            );
          }}
        />
      )}

      {/* Bottom fade gradient */}
      <View style={styles.bottomFade} pointerEvents="none">
        <LinearGradient
          colors={['transparent', `${DARK_BG}CC`, DARK_BG]}
          style={{ flex: 1 }}
          pointerEvents="none"
        />
      </View>

      {/* ── Quick Action Pills (deal context) ──────────────────────────── */}
      {params.requestId && dealStatus === 'active' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.actionPillsRow}
          contentContainerStyle={styles.actionPillsContent}
        >
          {[
            { icon: 'navigate-outline',     label: 'On my way!',    color: Brand.success,      message: '🚀 On my way! Be there soon.' },
            { icon: 'time-outline',         label: 'Running late',  color: Brand.warning,      message: '⏰ Running a bit late, sorry! Be there in 10.' },
            { icon: 'location-outline',     label: 'Send location', color: Brand.primaryLight, message: '📍 Here\'s my location — see you there!' },
            { icon: 'close-circle-outline', label: 'Can\'t make it',color: Brand.error,        message: '😔 Sorry, I can\'t make it anymore. Apologies!' },
          ].map((action, i) => (
            <MotiView
              key={i}
              from={{ opacity: 0, translateX: -12 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={{ type: 'spring', ...Springs.button, delay: i * 60 }}
            >
              <TouchableOpacity
                style={[styles.actionPill, { borderColor: action.color + '55' }]}
                activeOpacity={0.7}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setMessageText(action.message);
                }}
              >
                <Ionicons name={action.icon as any} size={13} color={action.color} />
                <Text style={[styles.actionPillText, { color: action.color }]}>{action.label}</Text>
              </TouchableOpacity>
            </MotiView>
          ))}
        </ScrollView>
      )}

      {/* ── Smart Quick Replies ─────────────────────────────────────────── */}
      {messages.length > 0 && !messages[messages.length - 1]?.isMe && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickRepliesRow}
          contentContainerStyle={styles.quickRepliesContent}
        >
          {SmartChat.getQuickReplies(
            messages[messages.length - 1]?.text || '',
            messages.length,
          ).map((reply: any, i: number) => (
            <MotiView
              key={i}
              from={{ opacity: 0, scale: 0.82 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', ...Springs.bouncy, delay: i * 70 }}
            >
              <TouchableOpacity
                style={styles.quickReplyChip}
                activeOpacity={0.7}
                onPress={() => {
                  if (Platform.OS !== 'web') Haptics.selectionAsync();
                  setMessageText(reply.text);
                }}
              >
                {reply.emoji && <Text style={styles.quickReplyEmoji}>{reply.emoji}</Text>}
                <Text style={styles.quickReplyText}>{reply.text}</Text>
              </TouchableOpacity>
            </MotiView>
          ))}
        </ScrollView>
      )}

      {/* ── Deal completion banner (active) ────────────────────────────── */}
      {params.requestId && dealStatus === 'active' && (
        <Animated.View style={[styles.dealBannerWrap, dealBannerStyle]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={async () => {
              Alert.alert(
                'Complete this deal?',
                'Both of you met up and everything went well?',
                [
                  { text: 'Not yet', style: 'cancel' },
                  {
                    text: 'Yes, complete it!',
                    onPress: async () => {
                      setDealStatus('completing');
                      try {
                        await ReviewService.markCompleted(params.requestId!);
                        setDealStatus('completed');
                        if (Platform.OS !== 'web')
                          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                        confettiRef.current?.start();
                        showToast('Deal completed! Leave a review', 'done');
                      } catch {
                        setDealStatus('active');
                        showToast('Failed to complete', 'error');
                      }
                    },
                  },
                ]
              );
            }}
            style={styles.dealBanner}
          >
            <LinearGradient
              colors={[`${Brand.success}EE`, Brand.success]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.dealBannerGradient}
            >
              {/* Inner shine */}
              <LinearGradient
                colors={['rgba(255,255,255,0.20)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 18 }]}
                pointerEvents="none"
              />
              <View style={styles.dealBannerIcon}>
                <Ionicons name="checkmark-circle" size={22} color="#FFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dealBannerTitle}>Mark Deal as Complete</Text>
                <Text style={styles.dealBannerSub}>Tap when you've both met up</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* ── Deal completion banner (review prompt) ─────────────────────── */}
      {params.requestId && dealStatus === 'completed' && (
        <Animated.View
          entering={FadeInUp.springify().damping(16)}
          style={styles.dealBannerWrap}
        >
          <TouchableOpacity
            style={styles.dealBanner}
            activeOpacity={0.85}
            onPress={() => {
              router.push({
                pathname: '/review' as any,
                params: {
                  requestId:    params.requestId!,
                  revieweeId:   params.userId,
                  revieweeName: userName,
                  storyId:      params.storyId || '',
                  category:     params.category || 'hangout',
                  storyTitle:   params.storyTitle || '',
                },
              });
            }}
          >
            <LinearGradient
              colors={['#FF9800EE', '#F4511E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.dealBannerGradient}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.20)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: 18 }]}
                pointerEvents="none"
              />
              <View style={styles.dealBannerIcon}>
                <Text style={{ fontSize: 20 }}>🔥</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.dealBannerTitle}>Leave a Flame Review</Text>
                <Text style={styles.dealBannerSub}>Rate your experience with {userName}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="rgba(255,255,255,0.7)" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* ── Input bar ──────────────────────────────────────────────────── */}
      <View style={styles.inputBarOuter}>
        {/* Glass surface */}
        <LinearGradient
          colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.04)']}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
        <View style={styles.inputBarRim} pointerEvents="none" />

        <View style={styles.inputBarInner}>
          {/* Attach button */}
          <Animated.View style={attachBtnStyle}>
            <TouchableOpacity
              style={styles.attachButton}
              activeOpacity={0.7}
              onPress={handleAttach}
            >
              <Ionicons name="add" size={26} color={TEXT_SEC} />
            </TouchableOpacity>
          </Animated.View>

          {/* Text input wrapper with glow border */}
          <Animated.View style={[styles.inputWrapper, inputWrapStyle]}>
            <TextInput
              ref={inputRef}
              style={styles.messageInput}
              placeholder="Type a message..."
              placeholderTextColor={TEXT_MUTED}
              value={messageText}
              onChangeText={setMessageText}
              onFocus={handleInputFocus}
              onBlur={handleInputBlur}
              multiline
              maxLength={500}
            />
            <TouchableOpacity
              style={styles.emojiBtn}
              onPress={() => showToast('Emoji picker coming soon', 'done')}
            >
              <Ionicons name="happy-outline" size={20} color={TEXT_MUTED} />
            </TouchableOpacity>
          </Animated.View>

          {/* Send / mic button */}
          {messageText.trim().length > 0 ? (
            <Animated.View style={sendBtnStyle}>
              <TouchableOpacity
                onPress={handleSend}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel="Send message"
              >
                <LinearGradient
                  colors={Brand.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sendButton}
                >
                  <LinearGradient
                    colors={['rgba(255,255,255,0.25)', 'transparent']}
                    start={{ x: 0.2, y: 0 }}
                    end={{ x: 0.8, y: 1 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                  <Ionicons name="send" size={17} color="#FFFFFF" style={{ marginLeft: 2 }} />
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
          ) : (
            <TouchableOpacity
              style={styles.micButton}
              activeOpacity={0.7}
              onPress={() => showToast('Voice messages coming soon', 'done')}
            >
              <Ionicons name="mic-outline" size={22} color={TEXT_SEC} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DARK_BG,
  },
  messagesFlex: {
    flex: 1,
  },

  // Background glow blobs
  glowBlobTR: {
    position: 'absolute',
    top: -80,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: `${Brand.primary}18`,
  },
  glowBlobBL: {
    position: 'absolute',
    bottom: 120,
    left: -100,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: `${Brand.pink}12`,
  },

  // Back button
  backBtn: {
    marginRight: 4,
  },
  backBtnInner: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },

  // Header user info
  headerUserInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 6,
  },
  avatarWrapper: {
    position: 'relative',
    width: 36,
    height: 36,
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: {
    fontSize: 15,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  headerMeta: {
    gap: 1,
  },
  headerName: {
    fontSize: 15,
    fontFamily: Font.bold,
    color: TEXT_PRIMARY,
    letterSpacing: 0.1,
  },
  headerStatus: {
    fontSize: 11,
    fontFamily: Font.regular,
    color: `${Brand.success}CC`,
    letterSpacing: 0.2,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typingLabel: {
    fontSize: 11,
    fontFamily: Font.regular,
    color: Brand.primaryLight,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 2,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },

  // Context banner
  contextBanner: {
    marginTop: GLASS_NAVBAR_HEIGHT,
    overflow: 'hidden',
  },
  contextBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: `${Brand.primary}22`,
  },
  contextIconDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Brand.primary,
  },
  contextText: {
    flex: 1,
    fontSize: 13,
    fontFamily: Font.semibold,
    color: Brand.primaryLight,
    letterSpacing: 0.3,
  },

  // Messages
  messagesContent: {
    paddingHorizontal: Spacing.screen,
    paddingBottom: 100, // space above input bar
    gap: 6,
  },
  messageGroup: {
    marginVertical: 2,
  },
  messageGroupConsecutive: {
    marginTop: 1,
  },
  messageGroupSent: {
    alignItems: 'flex-end',
  },
  messageGroupReceived: {
    alignItems: 'flex-start',
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    maxWidth: '78%',
  },
  messageRowSent: {
    justifyContent: 'flex-end',
  },
  messageRowReceived: {
    justifyContent: 'flex-start',
  },
  msgAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 18,
  },
  msgAvatarGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgAvatarHidden: {
    opacity: 0,
  },
  msgAvatarText: {
    fontSize: 12,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  bubbleCol: {
    gap: 3,
  },

  // Sent bubble — gradient
  sentBubble: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 18,
    borderBottomRightRadius: 5,
    overflow: 'hidden',
  },
  sentText: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: '#FFFFFF',
    lineHeight: 22,
  },

  // Received bubble — glass
  receivedBubble: {
    backgroundColor: DARK_SURFACE,
    borderWidth: 1,
    borderColor: DARK_BORDER,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 18,
    borderBottomLeftRadius: 5,
  },
  receivedText: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: TEXT_PRIMARY,
    lineHeight: 22,
  },

  // Timestamps
  timestampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 4,
  },
  timestampRowSent: {
    justifyContent: 'flex-end',
  },
  timestamp: {
    fontSize: 10,
    fontFamily: Font.medium,
    color: TEXT_MUTED,
    letterSpacing: 0.2,
  },

  // Bottom fade
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    pointerEvents: 'none' as any,
  },

  // Action pills
  actionPillsRow: {
    maxHeight: 44,
    marginBottom: 4,
  },
  actionPillsContent: {
    paddingHorizontal: Spacing.screen,
    gap: 8,
    alignItems: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  actionPillText: {
    fontSize: 12,
    fontFamily: Font.semibold,
  },

  // Quick replies
  quickRepliesRow: {
    maxHeight: 46,
    marginBottom: 4,
  },
  quickRepliesContent: {
    paddingHorizontal: Spacing.screen,
    paddingVertical: 5,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickReplyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: DARK_BORDER,
    gap: 4,
  },
  quickReplyEmoji: {
    fontSize: 13,
  },
  quickReplyText: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: TEXT_PRIMARY,
  },

  // Deal banners
  dealBannerWrap: {
    marginHorizontal: Spacing.screen,
    marginBottom: 8,
    borderRadius: 18,
    overflow: 'hidden',
    ...Shadows.colored(Brand.success),
  },
  dealBanner: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  dealBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 12,
  },
  dealBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.20)',
  },
  dealBannerTitle: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  dealBannerSub: {
    fontSize: 11,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 1,
  },

  // Input bar
  inputBarOuter: {
    overflow: 'hidden',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingBottom: Platform.OS === 'ios' ? 28 : 10,
  },
  inputBarRim: {
    ...StyleSheet.absoluteFillObject,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
  },
  inputBarInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 10,
    gap: 10,
  },
  attachButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: DARK_BORDER,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DARK_INPUT_BG,
    borderRadius: BorderRadius.xl,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: 14,
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 10,
    elevation: 0,
  },
  messageInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: Font.regular,
    color: TEXT_PRIMARY,
    paddingVertical: 9,
    maxHeight: 100,
    minHeight: 38,
  },
  emojiBtn: {
    marginLeft: 6,
    padding: 2,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...Shadows.colored(Brand.primary),
  },
  micButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: DARK_BORDER,
  },
});

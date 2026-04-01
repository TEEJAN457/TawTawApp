import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  Keyboard,
  ScrollView,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { FlashList, FlashListRef } from '@shopify/flash-list';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
// TODO: Switch to react-native-keyboard-controller in dev build
// import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { KeyboardAvoidingView } from 'react-native';
import { Brand, Shadows, Font, BorderRadius, Spacing } from '../constants/theme';
import { showToast } from '../components/ui/Toast';
import { ReviewService } from '../services/reviews';
import ConfettiCannon from 'react-native-confetti-cannon';
import { MOCK_MESSAGES } from '../constants/mockData';
import { ChatService } from '../services/chat';
import { SmartChat } from '../services/smart-chat';
import { useMessages } from '../hooks/useSupabase';
import { supabase } from '../lib/supabase';

export default function ChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userId: string; userName: string; conversationId?: string; storyTitle?: string; requestId?: string; storyId?: string; category?: string }>();
  const [messageText, setMessageText] = useState('');
  const listRef = useRef<FlashListRef<any>>(null);
  const confettiRef = useRef<any>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [dealStatus, setDealStatus] = useState<'active' | 'completing' | 'completed'>('active');
  const bannerPulse = useRef(new Animated.Value(1)).current;
  const bannerGlow = useRef(new Animated.Value(0)).current;

  // Breathing pulse on deal banner to draw attention
  useEffect(() => {
    if (!params.requestId) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(bannerPulse, { toValue: 1.02, duration: 1500, useNativeDriver: true }),
        Animated.timing(bannerPulse, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    );
    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(bannerGlow, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(bannerGlow, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    );
    pulse.start();
    glow.start();
    return () => { pulse.stop(); glow.stop(); };
  }, [params.requestId, dealStatus]);

  const conversationId = params.conversationId || null;
  const userName = params.userName || 'User';

  // Get current user ID
  React.useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setCurrentUserId(user.id);
    });
  }, []);

  // Fetch real messages if conversationId is provided, otherwise use mock
  const { messages: supaMessages, setMessages: setSupaMessages } = useMessages(conversationId);
  const [mockMessages, setMockMessages] = useState(MOCK_MESSAGES);

  // Use Supabase messages if we have a conversationId, otherwise mock
  const messages = conversationId
    ? supaMessages.map(m => ({
        id: m.id,
        senderId: m.sender_id,
        text: m.text,
        isMe: m.sender_id === currentUserId,
        time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }))
    : mockMessages;

  const handleSend = async () => {
    if (!messageText.trim()) return;
    const text = messageText.trim();
    setMessageText('');
    Keyboard.dismiss();
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (conversationId) {
      try {
        await ChatService.sendMessage(conversationId, text);
      } catch {
        showToast('Message failed to send', 'error');
      }
    } else {
      // Mock fallback
      const newMsg = {
        id: `m${Date.now()}`,
        senderId: 'me',
        text,
        isMe: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMockMessages(prev => [...prev, newMsg]);
    }

    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {/* Confetti for deal completion */}
      <ConfettiCannon
        ref={confettiRef}
        count={100}
        origin={{ x: Dimensions.get('window').width / 2, y: -20 }}
        autoStart={false}
        fadeOut
        colors={[Brand.primary, Brand.accent, Brand.pink, '#FF9800', Brand.success]}
      />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={24} color={Brand.text} />
        </TouchableOpacity>

        <View style={styles.headerUserInfo}>
          <View style={styles.avatarContainer}>
            <View style={styles.headerAvatar}>
              <Text style={styles.headerAvatarText}>{userName.charAt(0)}</Text>
            </View>
            <View style={styles.headerOnlineDot} />
          </View>
          <View>
            <Text style={styles.headerName}>{userName}</Text>
            <Text style={styles.headerStatus}>Online</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.7} onPress={() => showToast('Calls coming soon', 'done')}>
            <Ionicons name="call-outline" size={22} color={Brand.text} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.7} onPress={() => Alert.alert('Options', '', [{ text: 'Report', style: 'destructive' }, { text: 'Block', style: 'destructive' }, { text: 'Cancel', style: 'cancel' }])}>
            <Ionicons name="ellipsis-vertical" size={22} color={Brand.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Context banner */}
      {params.storyTitle ? (
        <View style={styles.contextBanner}>
          <Text style={styles.contextText}>🎉 {params.storyTitle}</Text>
        </View>
      ) : null}

      {/* Messages */}
      <FlashList
        ref={listRef}
        data={messages}
        extraData={messages.length}

        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.messagesContent}
        onLoad={() => listRef.current?.scrollToEnd({ animated: false })}
        renderItem={({ item: msg, index }) => {
          const isMe = msg.isMe;
          const showAvatar = !isMe && (index === 0 || messages[index - 1]?.isMe);

          return (
            <View
              style={[
                styles.messageGroup,
                isMe ? styles.messageGroupSent : styles.messageGroupReceived,
              ]}
            >
              <View style={[
                styles.messageRow,
                isMe ? styles.messageRowSent : styles.messageRowReceived,
              ]}>
                {!isMe && (
                  <View style={[styles.msgAvatar, !showAvatar && styles.msgAvatarHidden]}>
                    <Text style={styles.msgAvatarText}>{userName.charAt(0)}</Text>
                  </View>
                )}
                <View style={styles.bubbleCol}>
                  {isMe ? (
                    <LinearGradient
                      colors={Brand.gradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.sentBubble}
                    >
                      <Text style={styles.sentText}>{msg.text}</Text>
                    </LinearGradient>
                  ) : (
                    <View style={styles.receivedBubble}>
                      <Text style={styles.receivedText}>{msg.text}</Text>
                    </View>
                  )}
                  <View style={[styles.timestampRow, isMe && styles.timestampRowSent]}>
                    <Text style={styles.timestamp}>{msg.time}</Text>
                    {isMe && (
                      <Ionicons name="checkmark-done" size={14} color={Brand.primary} />
                    )}
                  </View>
                </View>
              </View>
            </View>
          );
        }}
      />

      {/* Quick Action Pills */}
      {params.requestId && dealStatus === 'active' && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.actionPillsRow}
          contentContainerStyle={styles.actionPillsContent}
        >
          {[
            { icon: 'navigate-outline', label: 'On my way!', color: Brand.success, message: '🚀 On my way! Be there soon.' },
            { icon: 'time-outline', label: 'Running late', color: Brand.warning, message: '⏰ Running a bit late, sorry! Be there in 10.' },
            { icon: 'location-outline', label: 'Send location', color: Brand.primaryLight, message: '📍 Here\'s my location — see you there!' },
            { icon: 'close-circle-outline', label: 'Can\'t make it', color: Brand.error, message: '😔 Sorry, I can\'t make it anymore. Apologies!' },
          ].map((action, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.actionPill, { borderColor: action.color + '40' }]}
              activeOpacity={0.7}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setMessageText(action.message);
              }}
            >
              <Ionicons name={action.icon as any} size={14} color={action.color} />
              <Text style={[styles.actionPillText, { color: action.color }]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Smart Quick Replies */}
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
          ).map((reply, i) => (
            <TouchableOpacity
              key={i}
              style={styles.quickReplyChip}
              activeOpacity={0.7}
              onPress={() => {
                setMessageText(reply.text);
              }}
            >
              {reply.emoji && <Text style={styles.quickReplyEmoji}>{reply.emoji}</Text>}
              <Text style={styles.quickReplyText}>{reply.text}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Deal action banner */}
      {params.requestId && dealStatus === 'active' && (
        <Animated.View style={{ transform: [{ scale: bannerPulse }] }}>
        <TouchableOpacity
          style={styles.dealBanner}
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
                      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
        >
          <LinearGradient
            colors={[Brand.success + 'DD', Brand.success]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.dealBannerGradient}
          >
            <Ionicons name="checkmark-circle" size={20} color="#FFF" />
            <Text style={styles.dealBannerText}>Mark Deal as Complete</Text>
          </LinearGradient>
        </TouchableOpacity>
        </Animated.View>
      )}

      {params.requestId && dealStatus === 'completed' && (
        <TouchableOpacity
          style={styles.dealBanner}
          activeOpacity={0.85}
          onPress={() => {
            router.push({
              pathname: '/review' as any,
              params: {
                requestId: params.requestId!,
                revieweeId: params.userId,
                revieweeName: userName,
                storyId: params.storyId || '',
                category: params.category || 'hangout',
                storyTitle: params.storyTitle || '',
              },
            });
          }}
        >
          <LinearGradient
            colors={['#FF9800DD', '#F4511E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.dealBannerGradient}
          >
            <Text style={{ fontSize: 18 }}>🔥</Text>
            <Text style={styles.dealBannerText}>Leave a Flame Review</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* Input bar */}
      <View style={styles.inputBar}>
        <TouchableOpacity style={styles.attachButton} activeOpacity={0.7} onPress={() => showToast('Attachments coming soon', 'done')}>
          <Ionicons name="add" size={28} color={Brand.textSecondary} />
        </TouchableOpacity>

        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.messageInput}
            placeholder="Type a message..."
            placeholderTextColor={Brand.textTertiary}
            value={messageText}
            onChangeText={setMessageText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity style={styles.emojiBtn} onPress={() => showToast('Emoji picker coming soon', 'done')}>
            <Ionicons name="happy-outline" size={22} color={Brand.textTertiary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity activeOpacity={0.85} onPress={handleSend} accessibilityRole="button" accessibilityLabel="Send message">
          <LinearGradient
            colors={Brand.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.sendButton}
          >
            <Ionicons name="send" size={18} color="#FFFFFF" style={{ marginLeft: 2 }} />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },

  // Action pills
  actionPillsRow: {
    maxHeight: 42,
    marginBottom: 6,
  },
  actionPillsContent: {
    paddingHorizontal: Spacing.screen,
    gap: 8,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: Brand.surface,
  },
  actionPillText: {
    fontSize: 12,
    fontFamily: Font.semibold,
  },

  // Deal banner
  dealBanner: {
    marginHorizontal: Spacing.screen,
    marginBottom: 8,
    borderRadius: 16,
    overflow: 'hidden',
  },
  dealBannerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  dealBannerText: {
    fontSize: 15,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surface,
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 12,
    paddingHorizontal: 16,
    ...Shadows.sm,
    shadowOpacity: 0.05,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerUserInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
  },
  avatarContainer: {
    position: 'relative',
  },
  headerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarText: {
    fontSize: 18,
    fontWeight: '700',
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  headerOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Brand.success,
    borderWidth: 2,
    borderColor: Brand.surface,
  },
  headerName: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: Font.bold,
    color: Brand.text,
    lineHeight: 20,
  },
  headerStatus: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: Brand.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Context Banner
  contextBanner: {
    backgroundColor: Brand.errorLight,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: `${Brand.errorLight}CC`,
    borderBottomColor: `${Brand.errorLight}CC`,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Font.semibold,
    color: Brand.primary,
    letterSpacing: 0.3,
  },

  // Messages
  messagesContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 24,
  },
  messageGroup: {},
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
    maxWidth: '75%',
  },
  messageRowSent: {
    justifyContent: 'flex-end',
  },
  messageRowReceived: {
    justifyContent: 'flex-start',
  },
  msgAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  msgAvatarHidden: {
    opacity: 0,
  },
  msgAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
  bubbleCol: {
    gap: 4,
  },
  sentBubble: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    ...Shadows.sm,
    shadowOpacity: 0.08,
  },
  sentText: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  receivedBubble: {
    backgroundColor: Brand.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    ...Shadows.sm,
    shadowOpacity: 0.06,
  },
  receivedText: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: Brand.text,
    lineHeight: 22,
  },
  timestampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  timestampRowSent: {
    justifyContent: 'flex-end',
  },
  timestamp: {
    fontSize: 11,
    color: Brand.textTertiary,
    fontWeight: '500',
    fontFamily: Font.medium,
  },

  // Input Bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surface,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 34 : 12,
    gap: 12,
    ...Shadows.md,
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: -4 },
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surfaceSecondary,
    borderRadius: BorderRadius.xl,
    paddingHorizontal: 16,
  },
  messageInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: Font.regular,
    color: Brand.text,
    paddingVertical: 10,
    maxHeight: 100,
    minHeight: 40,
  },
  emojiBtn: {
    marginLeft: 8,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
    shadowOpacity: 0.15,
  },

  // Quick replies
  quickRepliesRow: {
    maxHeight: 44,
    backgroundColor: Brand.background,
    borderTopWidth: 1,
    borderTopColor: Brand.border + '40',
  },
  quickRepliesContent: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
    flexDirection: 'row',
  },
  quickReplyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surface,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: 4,
  },
  quickReplyEmoji: {
    fontSize: 14,
  },
  quickReplyText: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: Brand.text,
  },
});

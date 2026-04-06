import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import Reanimated, {
  useSharedValue,
  useAnimatedScrollHandler,
} from 'react-native-reanimated';
import { MotiView } from 'moti';
import { Brand, Font, BorderRadius, Spacing, Shadows, Springs, Typography } from '../constants/theme';
import { FLAME_LEVELS, FlameLevel, getVibeTagsForCategory } from '../constants/reviews';
import FlameRating from '../components/ui/FlameRating';
import BrandAvatar from '../components/ui/BrandAvatar';
import GlassNavbar, { GLASS_NAVBAR_HEIGHT } from '../components/ui/GlassNavbar';
import { ReviewService } from '../services/reviews';
import { showToast } from '../components/ui/Toast';

const { width: SW } = Dimensions.get('window');

// ─── Dark theme tokens for this screen ───
const DK = {
  bg: '#2A1520',
  bgDeep: '#1C0E16',
  surface: 'rgba(255, 255, 255, 0.05)',
  surfaceElevated: 'rgba(255, 255, 255, 0.08)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderBright: 'rgba(255, 255, 255, 0.18)',
  text: '#FAF0F0',
  textSecondary: 'rgba(250, 240, 240, 0.70)',
  textTertiary: 'rgba(250, 240, 240, 0.40)',
};

// ─── Gradient divider line ───
function GradientDivider({ color = Brand.primary }: { color?: string }) {
  return (
    <LinearGradient
      colors={['transparent', color + '40', color + '20', 'transparent']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.divider}
      pointerEvents="none"
    />
  );
}

// ─── Section header ───
function SectionHeader({
  title,
  hint,
  index,
}: {
  title: string;
  hint?: string;
  index: number;
}) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 14 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'spring', delay: index * 100, ...Springs.gentle }}
      style={styles.sectionHeaderRow}
    >
      <Text style={styles.sectionTitle}>{title}</Text>
      {hint ? <Text style={styles.sectionHint}>{hint}</Text> : null}
    </MotiView>
  );
}

// ─── Glass tag chip ───
function VibeTagChip({
  tag,
  isSelected,
  flameColor,
  onPress,
  index,
}: {
  tag: { id: string; label: string; icon: string };
  isSelected: boolean;
  flameColor: string;
  onPress: () => void;
  index: number;
}) {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', delay: 300 + index * 45, ...Springs.bouncy }}
    >
      <TouchableOpacity
        style={[
          styles.tagChip,
          isSelected && {
            backgroundColor: flameColor + '18',
            borderColor: flameColor + '60',
          },
        ]}
        onPress={onPress}
        activeOpacity={0.75}
      >
        {/* Selected glow backdrop */}
        {isSelected && (
          <View
            style={[StyleSheet.absoluteFill, styles.tagGlowBg, { backgroundColor: flameColor + '10' }]}
            pointerEvents="none"
          />
        )}
        <Ionicons
          name={tag.icon as any}
          size={15}
          color={isSelected ? flameColor : DK.textTertiary}
        />
        <Text style={[styles.tagText, isSelected && { color: flameColor }]}>
          {tag.label}
        </Text>
      </TouchableOpacity>
    </MotiView>
  );
}

// ─── Animated checkmark for success ───
function AnimatedCheckmark() {
  return (
    <MotiView
      from={{ scale: 0, rotate: '-30deg' }}
      animate={{ scale: 1, rotate: '0deg' }}
      transition={{ type: 'spring', delay: 200, damping: 10, stiffness: 160, mass: 0.6 }}
      style={styles.checkmarkWrap}
    >
      <LinearGradient
        colors={[Brand.primaryLight, Brand.primary, Brand.primaryDark]}
        style={styles.checkmarkGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      >
        <Ionicons name="checkmark" size={52} color="#FFFFFF" />
      </LinearGradient>
    </MotiView>
  );
}

// ─── Main Screen ───
export default function ReviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    requestId: string;
    revieweeId: string;
    revieweeName: string;
    storyId: string;
    category: string;
    storyTitle: string;
  }>();

  // ─── State ───
  const [flameRating, setFlameRating] = useState<FlameLevel | 0>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [countdown, setCountdown] = useState(3);

  const confettiRef = useRef<any>(null);
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const category = params.category || 'hangout';
  const vibeTags = getVibeTagsForCategory(category);
  const flameDef = flameRating > 0 ? FLAME_LEVELS[flameRating - 1] : null;

  // Character count color
  const charCount = note.length;
  const charColor =
    charCount > 180 ? Brand.error :
    charCount > 140 ? Brand.warning :
    DK.textTertiary;

  // ─── Tag toggle ───
  const toggleTag = useCallback((tagId: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(t => t !== tagId)
        : prev.length < 5
          ? [...prev, tagId]
          : prev
    );
  }, []);

  // ─── Submit ───
  const handleSubmit = async () => {
    if (flameRating === 0) {
      Alert.alert('Rate your experience', 'Tap the flames to set your rating');
      return;
    }
    if (selectedTags.length === 0) {
      Alert.alert('Pick at least one vibe', 'What stood out about this person?');
      return;
    }

    setSubmitting(true);
    try {
      await ReviewService.submitReview({
        story_id: params.storyId,
        request_id: params.requestId,
        reviewer_id: '',
        reviewee_id: params.revieweeId,
        flame_rating: flameRating,
        vibe_tags: selectedTags,
        note: note.trim() || null,
        category: category,
      });

      setSubmitted(true);

      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      // Start confetti slightly delayed
      setTimeout(() => confettiRef.current?.start(), 300);

      showToast('Review sent!', 'done');

      // Countdown + auto-navigate
      let c = 3;
      const iv = setInterval(() => {
        c -= 1;
        setCountdown(c);
        if (c <= 0) {
          clearInterval(iv);
          router.canGoBack() ? router.back() : router.push('/(tabs)');
        }
      }, 1000);
    } catch (err: any) {
      Alert.alert('Failed', err?.message || 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Success Screen ───
  if (submitted) {
    return (
      <View style={[styles.container, styles.successBg]}>
        {/* Background orbs */}
        <View style={[styles.orb, styles.orbTopLeft, { backgroundColor: Brand.primary + '20' }]} pointerEvents="none" />
        <View style={[styles.orb, styles.orbBottomRight, { backgroundColor: Brand.accent + '18' }]} pointerEvents="none" />

        <ConfettiCannon
          ref={confettiRef}
          count={150}
          origin={{ x: SW / 2, y: -20 }}
          autoStart={false}
          fadeOut
          colors={[Brand.primary, Brand.accent, Brand.pink, Brand.primaryLight, '#FF9800', '#FFEB3B']}
        />

        <MotiView
          from={{ opacity: 0, scale: 0.7, translateY: 30 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 100, damping: 14, stiffness: 130, mass: 0.6 }}
          style={styles.successContent}
        >
          <AnimatedCheckmark />

          <MotiView
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', delay: 450, duration: 380 }}
          >
            <Text style={styles.successTitle}>
              {flameDef?.label || 'Review'} Sent!
            </Text>
          </MotiView>

          <MotiView
            from={{ opacity: 0, translateY: 16 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', delay: 580, duration: 360 }}
          >
            <Text style={styles.successSubtitle}>
              Your review helps build the TawTaw community
            </Text>
          </MotiView>

          {/* Flame badge */}
          <MotiView
            from={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', delay: 700, damping: 12, stiffness: 160 }}
            style={[styles.successFlameBadge, flameDef && { backgroundColor: flameDef.color + '22', borderColor: flameDef.color + '40' }]}
          >
            <Text style={styles.successFlameEmoji}>🔥</Text>
            <Text style={[styles.successFlameName, flameDef && { color: flameDef.color }]}>
              {flameDef?.name?.toUpperCase() || 'FLAME'}
            </Text>
          </MotiView>

          {/* Countdown */}
          <MotiView
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ type: 'timing', delay: 900, duration: 300 }}
            style={styles.countdownWrap}
          >
            <Text style={styles.countdownText}>
              Closing in {countdown}…
            </Text>
          </MotiView>
        </MotiView>
      </View>
    );
  }

  // ─── Main Form ───
  return (
    <View style={styles.container}>
      {/* Atmospheric background orbs */}
      <View
        style={[styles.orb, styles.orbTopRight, { backgroundColor: (flameDef?.color || Brand.primary) + '14' }]}
        pointerEvents="none"
      />
      <View
        style={[styles.orb, styles.orbBottomLeft, { backgroundColor: Brand.accent + '10' }]}
        pointerEvents="none"
      />

      {/* GlassNavbar */}
      <GlassNavbar scrollY={scrollY} dark>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.push('/(tabs)')}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={22} color={DK.text} />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>Rate Experience</Text>

        {/* Right spacer to balance */}
        <View style={{ width: 40 }} />
      </GlassNavbar>

      {/* Scrollable content */}
      <Reanimated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingTop: GLASS_NAVBAR_HEIGHT + 16 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >

        {/* ── Profile Card ── */}
        <MotiView
          from={{ opacity: 0, translateY: 24 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 60, ...Springs.gentle }}
          style={styles.profileCard}
        >
          {/* Glass card backing */}
          <LinearGradient
            colors={['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.03)']}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          />
          <View style={styles.profileCardRim} pointerEvents="none" />

          <BrandAvatar name={params.revieweeName || 'User'} size={80} />
          <Text style={styles.revieweeName}>{params.revieweeName || 'User'}</Text>
          <Text style={styles.storyTitle}>{params.storyTitle || 'Story'}</Text>

          {/* Category badge */}
          <View style={[styles.categoryBadge, { backgroundColor: (Brand as any)[category] + '22' || Brand.primary + '22' }]}>
            <Text style={[styles.categoryBadgeText, { color: (Brand as any)[category] || Brand.primary }]}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </Text>
          </View>
        </MotiView>

        <GradientDivider color={flameDef?.color || Brand.primary} />

        {/* ── Flame Rating Section ── */}
        <View style={styles.section}>
          <SectionHeader title="How was it?" index={1} />

          <MotiView
            from={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', delay: 180, ...Springs.gentle }}
          >
            {/* Glow behind flames — intensifies with rating */}
            <View style={styles.flameGlowWrap}>
              {flameRating > 0 && (
                <MotiView
                  from={{ opacity: 0 }}
                  animate={{ opacity: flameRating / 5 }}
                  transition={{ type: 'timing', duration: 350 }}
                  style={[
                    StyleSheet.absoluteFill,
                    styles.flameGlow,
                    { backgroundColor: (flameDef?.color || Brand.primary) + '28' },
                  ]}
                  pointerEvents="none"
                />
              )}
              <FlameRating
                value={flameRating}
                onChange={(level) => {
                  // Scale haptic intensity with level
                  if (Platform.OS !== 'web') {
                    if (level >= 5) {
                      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                    } else if (level >= 3) {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
                    } else {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    }
                  }
                  setFlameRating(level);
                }}
                size="lg"
              />
            </View>
          </MotiView>

          {/* Level description with entrance animation */}
          {flameDef ? (
            <MotiView
              key={`level-${flameDef.level}`}
              from={{ opacity: 0, translateY: 10, scale: 0.92 }}
              animate={{ opacity: 1, translateY: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 14, stiffness: 160 }}
              style={styles.levelDescRow}
            >
              <View style={[styles.levelDescPill, { backgroundColor: flameDef.color + '20', borderColor: flameDef.color + '40' }]}>
                <Text style={[styles.levelDescText, { color: flameDef.color }]}>
                  {LEVEL_DESCRIPTIONS[flameDef.level]}
                </Text>
              </View>
            </MotiView>
          ) : (
            <MotiView
              from={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: 'timing', delay: 300, duration: 300 }}
              style={styles.levelDescRow}
            >
              <Text style={styles.levelHintText}>Tap a flame to rate</Text>
            </MotiView>
          )}
        </View>

        <GradientDivider color={flameDef?.color || Brand.primary} />

        {/* ── Vibe Tags Section ── */}
        <View style={styles.section}>
          <SectionHeader title="What stood out?" hint="pick up to 5" index={2} />

          {/* Max-5 progress indicator */}
          <MotiView
            from={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ type: 'timing', delay: 250, duration: 300 }}
            style={styles.tagProgressRow}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <MotiView
                key={i}
                from={{ scaleX: 0.6, opacity: 0.3 }}
                animate={{
                  scaleX: 1,
                  opacity: selectedTags.length > i ? 1 : 0.3,
                }}
                transition={{ type: 'spring', delay: i * 40, ...Springs.button }}
                style={[
                  styles.tagProgressDot,
                  {
                    backgroundColor:
                      selectedTags.length > i
                        ? (flameDef?.color || Brand.primary)
                        : DK.border,
                  },
                ]}
              />
            ))}
            <Text style={styles.tagProgressLabel}>
              {selectedTags.length}/5
            </Text>
          </MotiView>

          <View style={styles.tagsGrid}>
            {vibeTags.map((tag, i) => (
              <VibeTagChip
                key={tag.id}
                tag={tag}
                isSelected={selectedTags.includes(tag.id)}
                flameColor={flameDef?.color || Brand.primary}
                onPress={() => toggleTag(tag.id)}
                index={i}
              />
            ))}
          </View>
        </View>

        <GradientDivider color={flameDef?.color || Brand.primary} />

        {/* ── Note Input Section ── */}
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 350, ...Springs.gentle }}
          style={styles.section}
        >
          <SectionHeader title="Anything to add?" hint="optional" index={3} />

          <View style={styles.noteCard}>
            {/* Glass card backing */}
            <LinearGradient
              colors={['rgba(255,255,255,0.07)', 'rgba(255,255,255,0.03)']}
              style={StyleSheet.absoluteFill}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
            />
            <View style={styles.noteCardRim} pointerEvents="none" />

            <TextInput
              style={styles.noteInput}
              placeholder="Write a short note…"
              placeholderTextColor={DK.textTertiary}
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={200}
              numberOfLines={3}
            />

            {/* Character counter */}
            <View style={styles.charCountRow}>
              <View style={[styles.charBar, { width: `${(charCount / 200) * 100}%` as any, backgroundColor: charColor + 'AA' }]} />
              <Text style={[styles.charCount, { color: charColor }]}>
                {charCount}/200
              </Text>
            </View>
          </View>
        </MotiView>

        {/* ── Submit Button ── */}
        <MotiView
          from={{ opacity: 0, translateY: 24 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', delay: 440, ...Springs.gentle }}
          style={styles.submitWrap}
        >
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || flameRating === 0}
            activeOpacity={0.88}
            style={[
              styles.submitBtn,
              (flameRating === 0 || submitting) && styles.submitBtnDisabled,
            ]}
          >
            <LinearGradient
              colors={
                flameRating > 0
                  ? [flameDef!.color + 'EE', flameDef!.color, flameDef!.color + 'CC']
                  : ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.06)']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.submitGradient}
            >
              {/* Inner shine */}
              {flameRating > 0 && (
                <LinearGradient
                  colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.06)', 'transparent']}
                  locations={[0, 0.35, 1]}
                  style={StyleSheet.absoluteFill}
                  pointerEvents="none"
                />
              )}
              {/* Rim */}
              <View style={styles.submitRim} pointerEvents="none" />

              {submitting ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Text style={[
                    styles.submitText,
                    flameRating === 0 && { color: DK.textTertiary },
                  ]}>
                    {flameRating > 0
                      ? `Send ${flameDef!.label} Review`
                      : 'Tap Flames to Rate'}
                  </Text>
                  {flameRating > 0 && (
                    <Text style={styles.submitEmoji}>🔥</Text>
                  )}
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </MotiView>

        <View style={{ height: 48 }} />
      </Reanimated.ScrollView>
    </View>
  );
}

// ─── Level descriptions ───
const LEVEL_DESCRIPTIONS: Record<number, string> = {
  1: 'A spark — something to build on',
  2: 'Warm — decent experience overall',
  3: 'Lit — genuinely enjoyed it',
  4: 'Fire — absolutely loved it',
  5: 'Blazing — the absolute best!',
};

// ─── Styles ───
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DK.bg,
  },
  successBg: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: DK.bgDeep,
  },

  // ── Atmospheric orbs ──
  orb: {
    position: 'absolute',
    borderRadius: 9999,
    pointerEvents: 'none' as any,
  },
  orbTopRight: {
    width: SW * 0.75,
    height: SW * 0.75,
    top: -SW * 0.25,
    right: -SW * 0.25,
  },
  orbTopLeft: {
    width: SW * 0.8,
    height: SW * 0.8,
    top: -SW * 0.2,
    left: -SW * 0.3,
  },
  orbBottomLeft: {
    width: SW * 0.65,
    height: SW * 0.65,
    bottom: -SW * 0.2,
    left: -SW * 0.2,
  },
  orbBottomRight: {
    width: SW * 0.6,
    height: SW * 0.6,
    bottom: -SW * 0.15,
    right: -SW * 0.15,
  },

  // ── Header ──
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: DK.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DK.border,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontFamily: Font.displayBold,
    color: DK.text,
    marginHorizontal: 8,
  },

  // ── Scroll ──
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.screen,
  },

  // ── Profile card ──
  profileCard: {
    alignItems: 'center',
    marginBottom: 28,
    paddingVertical: 28,
    paddingHorizontal: 24,
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DK.border,
    ...Shadows.md,
  },
  profileCardRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    borderLeftColor: 'rgba(255,255,255,0.06)',
    borderRightColor: 'rgba(255,255,255,0.06)',
    borderBottomColor: 'rgba(255,255,255,0.02)',
  },
  revieweeName: {
    fontSize: 26,
    fontFamily: Font.displayBold,
    color: DK.text,
    marginTop: 14,
    textAlign: 'center',
  },
  storyTitle: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: DK.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  categoryBadge: {
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  categoryBadgeText: {
    ...Typography.overline,
    letterSpacing: 1.2,
  },

  // ── Divider ──
  divider: {
    height: 1,
    marginBottom: 28,
  },

  // ── Section ──
  section: {
    marginBottom: 28,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 19,
    fontFamily: Font.displayBold,
    color: DK.text,
  },
  sectionHint: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: DK.textTertiary,
  },

  // ── Flame ──
  flameGlowWrap: {
    alignItems: 'center',
    borderRadius: BorderRadius.xl,
    paddingVertical: 20,
    paddingHorizontal: 12,
    overflow: 'hidden',
  },
  flameGlow: {
    borderRadius: BorderRadius.xl,
  },
  levelDescRow: {
    alignItems: 'center',
    marginTop: 12,
  },
  levelDescPill: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  levelDescText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    letterSpacing: 0.2,
  },
  levelHintText: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: DK.textTertiary,
  },

  // ── Tags ──
  tagProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  tagProgressDot: {
    width: 24,
    height: 4,
    borderRadius: 2,
  },
  tagProgressLabel: {
    fontSize: 12,
    fontFamily: Font.bold,
    color: DK.textTertiary,
    marginLeft: 4,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    backgroundColor: DK.surface,
    borderWidth: 1.5,
    borderColor: DK.border,
    overflow: 'hidden',
  },
  tagGlowBg: {
    borderRadius: BorderRadius.full,
  },
  tagText: {
    fontSize: 13,
    fontFamily: Font.semibold,
    color: DK.textSecondary,
  },

  // ── Note card ──
  noteCard: {
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DK.border,
    padding: 16,
    ...Shadows.sm,
  },
  noteCardRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.10)',
    borderLeftColor: 'rgba(255,255,255,0.05)',
    borderRightColor: 'rgba(255,255,255,0.05)',
    borderBottomColor: 'transparent',
  },
  noteInput: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: DK.text,
    minHeight: 84,
    textAlignVertical: 'top',
  },
  charCountRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  charBar: {
    height: 2,
    borderRadius: 1,
    flex: 1,
    maxWidth: 80,
  },
  charCount: {
    fontSize: 12,
    fontFamily: Font.semibold,
  },

  // ── Submit ──
  submitWrap: {
    marginTop: 8,
  },
  submitBtn: {
    borderRadius: BorderRadius.button,
    overflow: 'hidden',
    ...Shadows.lg,
  },
  submitBtnDisabled: {
    opacity: 0.45,
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 19,
    gap: 10,
    borderRadius: BorderRadius.button,
    overflow: 'hidden',
  },
  submitRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: BorderRadius.button,
    borderWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.22)',
    borderLeftColor: 'rgba(255,255,255,0.10)',
    borderRightColor: 'rgba(255,255,255,0.10)',
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  submitText: {
    fontSize: 18,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  submitEmoji: {
    fontSize: 20,
  },

  // ── Success ──
  successContent: {
    alignItems: 'center',
    paddingHorizontal: Spacing.screen,
  },
  checkmarkWrap: {
    marginBottom: 24,
  },
  checkmarkGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.xl,
  },
  successTitle: {
    fontSize: 34,
    fontFamily: Font.displayBold,
    color: DK.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  successSubtitle: {
    fontSize: 16,
    fontFamily: Font.medium,
    color: DK.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 24,
  },
  successFlameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
  },
  successFlameEmoji: {
    fontSize: 20,
  },
  successFlameName: {
    fontSize: 14,
    fontFamily: Font.bold,
    letterSpacing: 1.5,
  },
  countdownWrap: {
    marginTop: 32,
  },
  countdownText: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: DK.textTertiary,
  },
});

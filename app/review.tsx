import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Platform,
  Animated,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import ConfettiCannon from 'react-native-confetti-cannon';
import { Brand, Font, BorderRadius, Spacing, Shadows, Springs } from '../constants/theme';
import { FLAME_LEVELS, FlameLevel, getVibeTagsForCategory, VibeTag } from '../constants/reviews';
import FlameRating from '../components/ui/FlameRating';
import BrandAvatar from '../components/ui/BrandAvatar';
import { ReviewService } from '../services/reviews';
import { showToast } from '../components/ui/Toast';

const { width: SW } = Dimensions.get('window');
const STATUS_H = Platform.OS === 'ios' ? 56 : 36;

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

  const [flameRating, setFlameRating] = useState<FlameLevel | 0>(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const confettiRef = useRef<any>(null);
  const successFade = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0.5)).current;
  // Staggered section animations
  const sectionAnims = [0, 1, 2, 3].map(() => ({
    fade: useRef(new Animated.Value(0)).current,
    slide: useRef(new Animated.Value(40)).current,
  }));

  React.useEffect(() => {
    const stagger = sectionAnims.map((anim, i) =>
      Animated.parallel([
        Animated.timing(anim.fade, { toValue: 1, duration: 400, delay: i * 120, useNativeDriver: true }),
        Animated.spring(anim.slide, { toValue: 0, delay: i * 120, ...Springs.gentle, useNativeDriver: true }),
      ])
    );
    Animated.parallel(stagger).start();
  }, []);

  const category = params.category || 'hangout';
  const vibeTags = getVibeTagsForCategory(category);

  const toggleTag = (tagId: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedTags(prev =>
      prev.includes(tagId)
        ? prev.filter(t => t !== tagId)
        : prev.length < 5
          ? [...prev, tagId]
          : prev // max 5 tags
    );
  };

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
        reviewer_id: '', // set by service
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
      confettiRef.current?.start();
      // Animate success screen in
      Animated.parallel([
        Animated.timing(successFade, { toValue: 1, duration: 400, useNativeDriver: true }),
        Animated.spring(successScale, { toValue: 1, damping: 12, stiffness: 150, mass: 0.5, useNativeDriver: true }),
      ]).start();
      showToast('Review sent!', 'done');

      // Auto-navigate back after confetti
      setTimeout(() => {
        router.canGoBack() ? router.back() : router.push('/(tabs)');
      }, 2500);
    } catch (err: any) {
      Alert.alert('Failed', err?.message || 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const flameDef = flameRating > 0 ? FLAME_LEVELS[flameRating - 1] : null;

  if (submitted) {
    return (
      <View style={[styles.container, styles.successContainer]}>
        <ConfettiCannon
          ref={confettiRef}
          count={120}
          origin={{ x: SW / 2, y: -20 }}
          autoStart
          fadeOut
          colors={[Brand.primary, Brand.accent, Brand.pink, Brand.primaryLight, '#FF9800']}
        />
        <Animated.View style={{ alignItems: 'center', opacity: successFade, transform: [{ scale: successScale }] }}>
          <Text style={styles.successEmoji}>🔥</Text>
          <Text style={styles.successTitle}>
            {flameDef?.label || 'Review'} Sent!
          </Text>
          <Text style={styles.successSubtitle}>
            Your review helps build the TawTaw community
          </Text>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.push('/(tabs)')}
          style={styles.backBtn}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={24} color={Brand.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Rate Your Experience</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Who are you reviewing */}
        <Animated.View style={[styles.profileCard, { opacity: sectionAnims[0].fade, transform: [{ translateY: sectionAnims[0].slide }] }]}>
          <BrandAvatar name={params.revieweeName || 'User'} size={72} />
          <Text style={styles.revieweeName}>{params.revieweeName || 'User'}</Text>
          <Text style={styles.storyTitle}>{params.storyTitle || 'Story'}</Text>
        </Animated.View>

        {/* Flame Rating */}
        <Animated.View style={[styles.section, { opacity: sectionAnims[1].fade, transform: [{ translateY: sectionAnims[1].slide }] }]}>
          <Text style={styles.sectionTitle}>How was it?</Text>
          <View style={styles.flameContainer}>
            <FlameRating
              value={flameRating}
              onChange={setFlameRating}
              size="lg"
            />
          </View>
        </Animated.View>

        {/* Vibe Tags */}
        <Animated.View style={[styles.section, { opacity: sectionAnims[2].fade, transform: [{ translateY: sectionAnims[2].slide }] }]}>
          <Text style={styles.sectionTitle}>
            What stood out?{' '}
            <Text style={styles.sectionHint}>(pick up to 5)</Text>
          </Text>
          <View style={styles.tagsGrid}>
            {vibeTags.map((tag) => {
              const isSelected = selectedTags.includes(tag.id);
              return (
                <TouchableOpacity
                  key={tag.id}
                  style={[
                    styles.tagChip,
                    isSelected && styles.tagChipSelected,
                    isSelected && flameDef && { borderColor: flameDef.color + '60', backgroundColor: flameDef.color + '12' },
                  ]}
                  onPress={() => toggleTag(tag.id)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={tag.icon as any}
                    size={16}
                    color={isSelected ? (flameDef?.color || Brand.primary) : Brand.textTertiary}
                  />
                  <Text style={[
                    styles.tagText,
                    isSelected && { color: flameDef?.color || Brand.primary },
                  ]}>
                    {tag.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* Optional Note */}
        <Animated.View style={[styles.section, { opacity: sectionAnims[3].fade, transform: [{ translateY: sectionAnims[3].slide }] }]}>
          <Text style={styles.sectionTitle}>
            Anything to add?{' '}
            <Text style={styles.sectionHint}>(optional)</Text>
          </Text>
          <View style={styles.noteInputWrap}>
            <TextInput
              style={styles.noteInput}
              placeholder="Write a short note..."
              placeholderTextColor={Brand.textTertiary}
              value={note}
              onChangeText={setNote}
              multiline
              maxLength={200}
              numberOfLines={3}
            />
            <Text style={styles.charCount}>{note.length}/200</Text>
          </View>
        </Animated.View>

        {/* Submit */}
        <View style={styles.submitWrap}>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || flameRating === 0}
            activeOpacity={0.85}
            style={[
              styles.submitBtn,
              (flameRating === 0) && styles.submitBtnDisabled,
            ]}
          >
            <LinearGradient
              colors={
                flameRating > 0
                  ? [flameDef!.color + 'DD', flameDef!.color]
                  : ['#C4BDB8', '#A09A96']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.submitGradient}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <>
                  <Text style={styles.submitText}>
                    {flameRating > 0 ? `Send ${flameDef!.label} Review` : 'Tap Flames to Rate'}
                  </Text>
                  {flameRating > 0 && <Text style={styles.submitEmoji}>🔥</Text>}
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  successContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: STATUS_H + 8,
    paddingHorizontal: Spacing.screen,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Brand.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Brand.surfaceSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: Font.displayBold,
    color: Brand.text,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 24,
    paddingHorizontal: Spacing.screen,
  },
  profileCard: {
    alignItems: 'center',
    marginBottom: 32,
  },
  revieweeName: {
    fontSize: 24,
    fontFamily: Font.displayBold,
    color: Brand.text,
    marginTop: 12,
  },
  storyTitle: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: Brand.textSecondary,
    marginTop: 4,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: Font.displaySemiBold,
    color: Brand.text,
    marginBottom: 16,
  },
  sectionHint: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: Brand.textTertiary,
  },
  flameContainer: {
    alignItems: 'center',
    paddingVertical: 8,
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
    backgroundColor: Brand.surfaceSecondary,
    borderWidth: 1.5,
    borderColor: Brand.border,
  },
  tagChipSelected: {
    backgroundColor: Brand.primary + '12',
    borderColor: Brand.primary + '50',
  },
  tagText: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: Brand.textSecondary,
  },
  noteInputWrap: {
    backgroundColor: Brand.surface,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderColor: Brand.border,
    padding: 16,
    ...Shadows.sm,
  },
  noteInput: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: Brand.text,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: Brand.textTertiary,
    textAlign: 'right',
    marginTop: 8,
  },
  submitWrap: {
    marginTop: 8,
  },
  submitBtn: {
    borderRadius: BorderRadius.button,
    overflow: 'hidden',
    ...Shadows.md,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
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
  successEmoji: {
    fontSize: 80,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 32,
    fontFamily: Font.displayBold,
    color: Brand.text,
    marginBottom: 8,
  },
  successSubtitle: {
    fontSize: 16,
    fontFamily: Font.medium,
    color: Brand.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Modal, Pressable } from 'react-native';
import LottieView from 'lottie-react-native';
import { MotiView } from 'moti';
import { Brand, Font, BorderRadius, Shadows, Spacing } from '../../constants/theme';
import { Text } from 'react-native';

// ============================================
// LOTTIE ANIMATION ASSETS
// Centralized registry — add new animations here
// ============================================
export const Animations = {
  loading: require('../../assets/animations/loading.json'),
  success: require('../../assets/animations/success.json'),
  welcome: require('../../assets/animations/welcome.json'),
  signup: require('../../assets/animations/signup.json'),
  camera: require('../../assets/animations/camera.json'),
  hangout: require('../../assets/animations/hangout.json'),
  activity: require('../../assets/animations/activity.json'),
  storyCreated: require('../../assets/animations/story-created.json'),
  emptyNotifications: require('../../assets/animations/empty-notifications.json'),
  emptyRequests: require('../../assets/animations/empty-requests.json'),
  emptySearch: require('../../assets/animations/empty-search.json'),
  networkError: require('../../assets/animations/network-error.json'),
} as const;

// ============================================
// LOADING INDICATOR
// Infinite loop — use inline or in containers
// ============================================
interface LottieLoadingProps {
  size?: number;
  message?: string;
}

export function LottieLoading({ size = 120, message }: LottieLoadingProps) {
  return (
    <View style={styles.centered}>
      <LottieView
        source={Animations.loading}
        autoPlay
        loop
        style={{ width: size, height: size }}
      />
      {message && (
        <Text style={styles.loadingMessage}>{message}</Text>
      )}
    </View>
  );
}

// ============================================
// SUCCESS ANIMATION
// Plays once, then calls onFinished
// ============================================
interface LottieSuccessProps {
  visible: boolean;
  size?: number;
  message?: string;
  onFinished?: () => void;
}

export function LottieSuccess({ visible, size = 150, message, onFinished }: LottieSuccessProps) {
  const animationRef = useRef<LottieView>(null);

  useEffect(() => {
    if (visible) {
      animationRef.current?.play();
    } else {
      animationRef.current?.reset();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <MotiView
      from={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ type: 'spring', damping: 15, stiffness: 150 }}
      style={styles.centered}
    >
      <LottieView
        ref={animationRef}
        source={Animations.success}
        loop={false}
        style={{ width: size, height: size }}
        onAnimationFinish={() => onFinished?.()}
      />
      {message && (
        <Text style={styles.successMessage}>{message}</Text>
      )}
    </MotiView>
  );
}

// ============================================
// LOADING DIALOG
// Non-dismissible modal overlay with loading anim
// ============================================
interface LottieLoadingDialogProps {
  visible: boolean;
  message?: string;
}

export function LottieLoadingDialog({ visible, message = 'Loading...' }: LottieLoadingDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.overlay}>
        <MotiView
          from={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 120 }}
          style={styles.dialogCard}
        >
          <LottieLoading message={message} />
        </MotiView>
      </View>
    </Modal>
  );
}

// ============================================
// SUCCESS DIALOG
// Modal with success animation + optional confetti
// ============================================
interface LottieSuccessDialogProps {
  visible: boolean;
  message?: string;
  onDismiss?: () => void;
}

export function LottieSuccessDialog({ visible, message = 'Success!', onDismiss }: LottieSuccessDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <Pressable style={styles.overlay} onPress={onDismiss}>
        <Pressable onPress={(e) => e.stopPropagation()}>
          <MotiView
            from={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 15, stiffness: 150 }}
            style={styles.dialogCard}
          >
            <LottieSuccess
              visible={visible}
              message={message}
              onFinished={onDismiss}
            />
          </MotiView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ============================================
// EMPTY STATE
// Reusable empty state with any Lottie + text
// Use for: no stories, no requests, no search results, etc.
// ============================================
interface LottieEmptyStateProps {
  animation: keyof typeof Animations;
  title: string;
  subtitle: string;
  size?: number;
  action?: React.ReactNode;
}

export function LottieEmptyState({ animation, title, subtitle, size = 180, action }: LottieEmptyStateProps) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'spring', damping: 20, stiffness: 100 }}
      style={styles.emptyContainer}
    >
      <LottieView
        source={Animations[animation]}
        autoPlay
        loop
        style={{ width: size, height: size }}
      />
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySubtitle}>{subtitle}</Text>
      {action && <View style={styles.emptyAction}>{action}</View>}
    </MotiView>
  );
}

// ============================================
// FULL-SCREEN LOTTIE
// For onboarding, welcome, auth screens
// ============================================
interface LottieHeroProps {
  animation: keyof typeof Animations;
  size?: number;
  loop?: boolean;
}

export function LottieHero({ animation, size = 280, loop = true }: LottieHeroProps) {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', damping: 20, stiffness: 100, delay: 200 }}
    >
      <LottieView
        source={Animations[animation]}
        autoPlay
        loop={loop}
        style={{ width: size, height: size }}
      />
    </MotiView>
  );
}

// ============================================
// NETWORK ERROR STATE
// Specific empty state for connectivity issues
// ============================================
interface LottieNetworkErrorProps {
  onRetry?: () => void;
  message?: string;
}

export function LottieNetworkError({ onRetry, message = 'No connection' }: LottieNetworkErrorProps) {
  return (
    <LottieEmptyState
      animation="networkError"
      title={message}
      subtitle="Check your internet and try again"
      action={
        onRetry ? (
          <Pressable style={styles.retryButton} onPress={onRetry}>
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        ) : undefined
      }
    />
  );
}

// ============================================
// STYLES
// ============================================
const styles = StyleSheet.create({
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingMessage: {
    marginTop: Spacing.sm,
    fontSize: 14,
    fontFamily: Font.medium,
    color: Brand.textSecondary,
  },
  successMessage: {
    marginTop: Spacing.sm,
    fontSize: 16,
    fontFamily: Font.semibold,
    color: Brand.success,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(43, 35, 37, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogCard: {
    backgroundColor: Brand.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadows.lg,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxxl,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: Font.displayBold,
    color: Brand.text,
    marginTop: Spacing.lg,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: Brand.textTertiary,
    marginTop: Spacing.xs,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyAction: {
    marginTop: Spacing.xl,
  },
  retryButton: {
    backgroundColor: Brand.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.button,
  },
  retryText: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: '#FFFFFF',
  },
});

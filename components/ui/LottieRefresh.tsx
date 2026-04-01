import React from 'react';
import { View, StyleSheet, RefreshControl, Platform } from 'react-native';
import LottieView from 'lottie-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Animations } from './LottieAnimations';
import { Brand } from '../../constants/theme';

interface LottieRefreshProps {
  refreshing: boolean;
  onRefresh: () => void;
}

export function LottieRefreshControl({ refreshing, onRefresh }: LottieRefreshProps) {
  return (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor="transparent"
      colors={['transparent']}
      style={{ backgroundColor: 'transparent' }}
      progressBackgroundColor="transparent"
    />
  );
}

export function LottieRefreshIndicator({ refreshing }: { refreshing: boolean }) {
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  React.useEffect(() => {
    if (refreshing) {
      scale.value = withSpring(1, { damping: 12, stiffness: 120 });
      opacity.value = withSpring(1);
    } else {
      scale.value = withSpring(0, { damping: 20, stiffness: 200 });
      opacity.value = withTiming(0, { duration: 200 });
    }
  }, [refreshing]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.indicator, animStyle]} pointerEvents="none">
      <View style={styles.lottieWrap}>
        <LottieView
          source={Animations.loading}
          autoPlay
          loop
          style={styles.lottie}
        />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    position: 'absolute',
    top: 80,
    alignSelf: 'center',
    zIndex: 100,
  },
  lottieWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(26,12,20,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  lottie: {
    width: 40,
    height: 40,
  },
});

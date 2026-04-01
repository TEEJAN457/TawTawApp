import React, { useRef } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Platform,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Brand, Font, Shadows, BorderRadius, Springs } from '../../constants/theme';

interface BrandButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline' | 'ghost' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export default function BrandButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  textStyle,
}: BrandButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      ...Springs.button,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      ...Springs.button,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (disabled || loading) return;
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const sizeStyles = SIZE_MAP[size];

  if (variant === 'primary' || variant === 'accent') {
    const colors = variant === 'primary'
      ? [Brand.primaryLight, Brand.primary, Brand.primaryDark] as const
      : Brand.accentGradient;
    const shadowColor = variant === 'primary' ? Brand.primary : Brand.accent;

    return (
      <Animated.View style={[fullWidth && { width: '100%' }, { transform: [{ scale: scaleAnim }] }, style]}>
        <TouchableOpacity
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
          disabled={disabled || loading}
        >
          <LinearGradient
            colors={disabled ? [Brand.border, Brand.border] : colors}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.3, y: 1 }}
            style={[
              styles.base,
              sizeStyles.container,
              !disabled && { ...Shadows.colored(shadowColor) },
            ]}
          >
            {/* Inner shine — TawTaw signature top highlight */}
            {!disabled && (
              <LinearGradient
                colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']}
                locations={[0, 0.3, 1]}
                style={[styles.innerShine, { borderRadius: sizeStyles.container.borderRadius }]}
                pointerEvents="none"
              />
            )}

            {/* Glass rim — subtle inner border */}
            {!disabled && (
              <View
                style={[
                  styles.glassRim,
                  { borderRadius: sizeStyles.container.borderRadius },
                ]}
                pointerEvents="none"
              />
            )}

            {loading ? (
              <ActivityIndicator color="#FFF" size="small" />
            ) : (
              <>
                {icon && <View style={styles.iconWrap}>{icon}</View>}
                <Text
                  style={[
                    styles.text,
                    sizeStyles.text,
                    { color: disabled ? Brand.textTertiary : '#FFFFFF' },
                    textStyle,
                  ]}
                >
                  {title}
                </Text>
                {iconRight && <View style={styles.iconWrap}>{iconRight}</View>}
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  }

  if (variant === 'outline') {
    return (
      <Animated.View style={[fullWidth && { width: '100%' }, { transform: [{ scale: scaleAnim }] }, style]}>
        <TouchableOpacity
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
          disabled={disabled || loading}
          style={[
            styles.base,
            styles.outline,
            sizeStyles.container,
            disabled && styles.outlineDisabled,
          ]}
        >
          {/* Subtle inner fill on outline */}
          <View
            style={[
              styles.outlineInner,
              { borderRadius: sizeStyles.container.borderRadius },
            ]}
            pointerEvents="none"
          />

          {loading ? (
            <ActivityIndicator color={Brand.primary} size="small" />
          ) : (
            <>
              {icon && <View style={styles.iconWrap}>{icon}</View>}
              <Text
                style={[
                  styles.text,
                  sizeStyles.text,
                  { color: disabled ? Brand.textTertiary : Brand.primary },
                  textStyle,
                ]}
              >
                {title}
              </Text>
              {iconRight && <View style={styles.iconWrap}>{iconRight}</View>}
            </>
          )}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  // ghost
  return (
    <Animated.View style={[fullWidth && { width: '100%' }, { transform: [{ scale: scaleAnim }] }, style]}>
      <TouchableOpacity
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        disabled={disabled || loading}
        style={[
          styles.base,
          sizeStyles.container,
        ]}
      >
        {icon && <View style={styles.iconWrap}>{icon}</View>}
        <Text
          style={[
            styles.text,
            sizeStyles.text,
            styles.ghostText,
            disabled && { color: Brand.textTertiary },
            textStyle,
          ]}
        >
          {title}
        </Text>
        {iconRight && <View style={styles.iconWrap}>{iconRight}</View>}
      </TouchableOpacity>
    </Animated.View>
  );
}

const SIZE_MAP = {
  sm: {
    container: { height: 42, paddingHorizontal: 20, borderRadius: BorderRadius.sm } as ViewStyle,
    text: { fontSize: 13 } as TextStyle,
  },
  md: {
    container: { height: 52, paddingHorizontal: 26, borderRadius: BorderRadius.button } as ViewStyle,
    text: { fontSize: 15 } as TextStyle,
  },
  lg: {
    container: { height: 56, paddingHorizontal: 32, borderRadius: BorderRadius.xl } as ViewStyle,
    text: { fontSize: 16 } as TextStyle,
  },
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  text: {
    fontFamily: Font.bold,
    letterSpacing: 0.3,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // TawTaw signature inner shine
  innerShine: {
    ...StyleSheet.absoluteFillObject,
  },

  // Glass rim — subtle inner border for depth
  glassRim: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },

  // Outline variant
  outline: {
    borderWidth: 2,
    borderColor: Brand.primary,
    backgroundColor: 'transparent',
    overflow: 'hidden',
  },
  outlineInner: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Brand.primary + '08',
  },
  outlineDisabled: {
    borderColor: Brand.border,
  },
  ghostText: {
    color: Brand.primary,
  },
});

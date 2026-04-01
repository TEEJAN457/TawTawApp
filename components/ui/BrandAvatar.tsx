import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Brand, Font } from '../../constants/theme';

interface BrandAvatarProps {
  name: string;
  size?: number;
  imageUrl?: string;
  showRing?: boolean;
  ringColors?: readonly [string, string, ...string[]];
  style?: ViewStyle;
  /** Karma score (0-5) — triggers temperature aura glow */
  karmaScore?: number;
}

/** Maps karma score to temperature aura color */
function getAuraColor(score: number): string | null {
  if (score <= 0) return null;           // no aura
  if (score < 1.5) return '#9E9E9E';    // spark — faint grey
  if (score < 2.5) return '#FFB74D';    // warm — soft amber
  if (score < 3.5) return '#FF9800';    // lit — orange
  if (score < 4.5) return '#F4511E';    // fire — warm red
  return '#D32F2F';                      // blazing — intense red
}

function getAuraIntensity(score: number): number {
  if (score <= 0) return 0;
  if (score < 2) return 0.08;
  if (score < 3) return 0.12;
  if (score < 4) return 0.18;
  return 0.25; // blazing
}

function BrandAvatar({
  name,
  size = 44,
  imageUrl,
  showRing = true,
  ringColors,
  style,
  karmaScore,
}: BrandAvatarProps) {
  const ringSize = size;
  const innerSize = size - 4;
  const fontSize = size * 0.38;
  const initial = name.charAt(0).toUpperCase();

  const gradientColors = ringColors || Brand.gradient;
  const auraColor = karmaScore ? getAuraColor(karmaScore) : null;
  const auraIntensity = karmaScore ? getAuraIntensity(karmaScore) : 0;

  // Temperature aura wrapper
  const AuraWrap = ({ children }: { children: React.ReactNode }) => {
    if (!auraColor || auraIntensity <= 0) return <>{children}</>;
    return (
      <View style={{
        shadowColor: auraColor,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: auraIntensity,
        shadowRadius: size * 0.4,
        elevation: auraIntensity > 0.15 ? 6 : 3,
      }}>
        {children}
      </View>
    );
  };

  if (!showRing) {
    return (
      <AuraWrap>
      <View style={[{ width: size, height: size, borderRadius: size / 2 }, style]}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={{ width: size, height: size, borderRadius: size / 2 }}
          />
        ) : (
          <View
            style={[
              styles.initials,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: Brand.primaryLight + '18',
              },
            ]}
          >
            <Text style={[styles.initialText, { fontSize, color: Brand.primary }]}>
              {initial}
            </Text>
          </View>
        )}
      </View>
      </AuraWrap>
    );
  }

  return (
    <AuraWrap>
    <LinearGradient
      colors={gradientColors}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        {
          width: ringSize,
          height: ringSize,
          borderRadius: ringSize / 2,
          padding: 2,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={{
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }}
        />
      ) : (
        <View
          style={[
            styles.initials,
            {
              width: innerSize,
              height: innerSize,
              borderRadius: innerSize / 2,
            },
          ]}
        >
          <Text style={[styles.initialText, { fontSize, color: Brand.primary }]}>
            {initial}
          </Text>
        </View>
      )}
    </LinearGradient>
    </AuraWrap>
  );
}

const styles = StyleSheet.create({
  initials: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialText: {
    fontFamily: Font.bold,
  },
});

export default React.memo(BrandAvatar);

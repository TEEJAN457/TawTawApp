import React from 'react';
import { View, StyleSheet, ViewStyle, ImageStyle } from 'react-native';
import { Image } from 'expo-image';

// ============================================
// BLURHASH IMAGE
// expo-image: native blurhash + caching + smooth fade
// ============================================

// Category-based placeholder colors
const CATEGORY_COLORS: Record<string, string> = {
  hangout: '#4A2A1E',
  ride: '#2A1520',
  tickets: '#1A1030',
  event: '#2A1528',
  service: '#1A2520',
  activity: '#2A2010',
  default: '#1A0C14',
};

// Default blurhash per category (warm tones matching brand)
const CATEGORY_BLURHASH: Record<string, string> = {
  hangout: 'L6Pj0^jt.mfQ~qfQfQfQ00ay%Mof',
  ride: 'L5H2EC=PM+yV0g-mq.wG9c010J}[',
  tickets: 'L4TSUA-;~qxu00%M%Mxu4nWB-;M{',
  event: 'L6PZfSi_.AyE~qi_RjfQ%MofIURj',
  service: 'L5PZfSi_.AyE~qi_RjfQ%MofIURj',
  activity: 'L8S~x4og~qj[_3fQM{fQ%Mj[IUay',
  default: 'L5H2EC=PM+yV0g-mq.wG9c010J}[',
};

interface BlurhashImageProps {
  uri: string;
  category?: string;
  blurhash?: string;
  style?: ImageStyle;
  containerStyle?: ViewStyle;
  borderRadius?: number;
}

export function BlurhashImage({
  uri,
  category = 'default',
  blurhash,
  style,
  containerStyle,
  borderRadius = 0,
}: BlurhashImageProps) {
  const placeholderColor = CATEGORY_COLORS[category] || CATEGORY_COLORS.default;
  const hash = blurhash || CATEGORY_BLURHASH[category] || CATEGORY_BLURHASH.default;

  return (
    <View style={[styles.container, containerStyle, { borderRadius, overflow: 'hidden' }]}>
      <Image
        source={{ uri }}
        placeholder={{ blurhash: hash }}
        placeholderContentFit="cover"
        style={[StyleSheet.absoluteFill, style]}
        contentFit="cover"
        transition={350}
        recyclingKey={uri}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#1A0C14',
  },
});

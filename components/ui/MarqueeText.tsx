import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Marquee from 'react-native-marquee';
import { Brand, Font, BorderRadius } from '../../constants/theme';

// ============================================
// LIVE TICKER / MARQUEE
// Auto-scrolling text for live activity banners
// "Ahmed is offering a ride nearby • Sara posted a hangout • ..."
// ============================================

interface LiveTickerProps {
  items: string[];
  speed?: number;
  separator?: string;
}

export function LiveTicker({ items, speed = 0.5, separator = '  •  ' }: LiveTickerProps) {
  const text = items.join(separator);

  return (
    <View style={styles.container}>
      <View style={styles.liveDot} />
      <Marquee
        style={styles.marquee}
        speed={speed}
        delay={1000}
        loop
      >
        <Text style={styles.text}>{text}</Text>
      </Marquee>
    </View>
  );
}

// Compact version for headers
interface LiveBannerProps {
  text: string;
  speed?: number;
}

export function LiveBanner({ text, speed = 0.3 }: LiveBannerProps) {
  return (
    <View style={styles.banner}>
      <View style={styles.bannerDot} />
      <Text style={styles.bannerLabel}>LIVE</Text>
      <Marquee
        style={styles.bannerMarquee}
        speed={speed}
        delay={800}
        loop
      >
        <Text style={styles.bannerText}>{text}</Text>
      </Marquee>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ADE80',
  },
  marquee: {
    flex: 1,
  },
  text: {
    fontSize: 13,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.65)',
  },

  // Banner variant
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(140,47,70,0.12)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(140,47,70,0.15)',
  },
  bannerDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Brand.primaryLight,
  },
  bannerLabel: {
    fontSize: 9,
    fontFamily: Font.bold,
    color: Brand.primaryLight,
    letterSpacing: 1,
  },
  bannerMarquee: {
    flex: 1,
  },
  bannerText: {
    fontSize: 12,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.55)',
  },
});

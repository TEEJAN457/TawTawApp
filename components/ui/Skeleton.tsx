import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { MotiView } from 'moti';
import { Brand, BorderRadius } from '../../constants/theme';

interface SkeletonProps {
  width: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width, height, borderRadius = BorderRadius.md, style }: SkeletonProps) {
  return (
    <MotiView
      from={{ opacity: 0.4 }}
      animate={{ opacity: 1 }}
      transition={{
        type: 'timing',
        duration: 800,
        loop: true,
      }}
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: Brand.border,
        },
        style,
      ]}
    />
  );
}

export function SkeletonCard() {
  return (
    <View style={skStyles.card}>
      <View style={skStyles.header}>
        <Skeleton width={44} height={44} borderRadius={22} />
        <View style={skStyles.headerText}>
          <Skeleton width={120} height={14} borderRadius={7} />
          <Skeleton width={80} height={10} borderRadius={5} style={{ marginTop: 6 }} />
        </View>
      </View>
      <Skeleton width="100%" height={16} borderRadius={8} style={{ marginTop: 16 }} />
      <Skeleton width="75%" height={16} borderRadius={8} style={{ marginTop: 8 }} />
      <Skeleton width="100%" height={200} borderRadius={16} style={{ marginTop: 16 }} />
      <View style={skStyles.actions}>
        <Skeleton width={80} height={32} borderRadius={16} />
        <Skeleton width={80} height={32} borderRadius={16} />
        <Skeleton width={80} height={32} borderRadius={16} />
      </View>
    </View>
  );
}

export function SkeletonStoryCircle() {
  return (
    <View style={skStyles.storyCircle}>
      <Skeleton width={64} height={64} borderRadius={32} />
      <Skeleton width={48} height={10} borderRadius={5} style={{ marginTop: 6 }} />
    </View>
  );
}

// Request card skeleton — matches requests page cards
export function SkeletonRequestCard() {
  return (
    <View style={skStyles.requestCard}>
      <View style={skStyles.header}>
        <Skeleton width={48} height={48} borderRadius={24} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Skeleton width={140} height={14} borderRadius={7} />
          <Skeleton width={100} height={12} borderRadius={6} style={{ marginTop: 6 }} />
        </View>
        <Skeleton width={70} height={28} borderRadius={BorderRadius.button} />
      </View>
      <Skeleton width="90%" height={14} borderRadius={7} style={{ marginTop: 14 }} />
      <View style={skStyles.requestChips}>
        <Skeleton width={80} height={26} borderRadius={BorderRadius.full} />
        <Skeleton width={60} height={26} borderRadius={BorderRadius.full} />
      </View>
    </View>
  );
}

// Chat message skeleton — alternating left/right bubbles
export function SkeletonChatMessage({ isOwn = false }: { isOwn?: boolean }) {
  return (
    <View style={[skStyles.chatRow, isOwn && skStyles.chatRowOwn]}>
      {!isOwn && <Skeleton width={32} height={32} borderRadius={16} />}
      <View style={{ marginLeft: isOwn ? 0 : 8, alignItems: isOwn ? 'flex-end' : 'flex-start' }}>
        <Skeleton
          width={isOwn ? 180 : 220}
          height={isOwn ? 36 : 48}
          borderRadius={BorderRadius.lg}
        />
        <Skeleton width={40} height={10} borderRadius={5} style={{ marginTop: 4 }} />
      </View>
    </View>
  );
}

// Profile header skeleton
export function SkeletonProfileHeader() {
  return (
    <View style={skStyles.profileHeader}>
      <Skeleton width={80} height={80} borderRadius={40} />
      <Skeleton width={140} height={20} borderRadius={10} style={{ marginTop: 12 }} />
      <Skeleton width={100} height={14} borderRadius={7} style={{ marginTop: 6 }} />
      <View style={skStyles.profileStats}>
        <View style={skStyles.statItem}>
          <Skeleton width={30} height={22} borderRadius={8} />
          <Skeleton width={50} height={12} borderRadius={6} style={{ marginTop: 4 }} />
        </View>
        <View style={skStyles.statItem}>
          <Skeleton width={30} height={22} borderRadius={8} />
          <Skeleton width={50} height={12} borderRadius={6} style={{ marginTop: 4 }} />
        </View>
        <View style={skStyles.statItem}>
          <Skeleton width={30} height={22} borderRadius={8} />
          <Skeleton width={50} height={12} borderRadius={6} style={{ marginTop: 4 }} />
        </View>
      </View>
    </View>
  );
}

// Category chip skeleton — for discover/filter rows
export function SkeletonCategoryChip() {
  return (
    <View style={skStyles.categoryChip}>
      <Skeleton width={36} height={36} borderRadius={12} />
      <Skeleton width={50} height={12} borderRadius={6} style={{ marginTop: 6 }} />
    </View>
  );
}

const skStyles = StyleSheet.create({
  card: {
    backgroundColor: Brand.surface,
    padding: 16,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    marginLeft: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  storyCircle: {
    alignItems: 'center',
    width: 72,
    gap: 0,
  },
  requestCard: {
    backgroundColor: Brand.surface,
    borderRadius: BorderRadius.card,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Brand.border,
  },
  requestChips: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  chatRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  chatRowOwn: {
    justifyContent: 'flex-end',
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  profileStats: {
    flexDirection: 'row',
    gap: 32,
    marginTop: 20,
  },
  statItem: {
    alignItems: 'center',
  },
  categoryChip: {
    alignItems: 'center',
    width: 72,
    paddingVertical: 12,
  },
});

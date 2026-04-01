import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius, Spacing } from '../../constants/theme';
import { ReminderService, Reminder } from '../../services/reminders';

/**
 * Smart reminder banners — shows contextual prompts based on user state.
 * Displays on home feed, auto-fetches on mount.
 */
export default function ReminderBanners() {
  const router = useRouter();
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    ReminderService.getReminders()
      .then(setReminders)
      .catch(() => {});
  }, []);

  const handleTap = (reminder: Reminder) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    switch (reminder.action) {
      case 'review':
        router.push({ pathname: '/review' as any, params: reminder.params });
        break;
      case 'chat':
        router.push({ pathname: '/chat' as any, params: reminder.params });
        break;
      case 'requests':
        router.push('/(tabs)/requests');
        break;
      case 'complete':
        router.push({ pathname: '/chat' as any, params: reminder.params });
        break;
    }
  };

  const handleDismiss = (id: string) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDismissed(prev => new Set(prev).add(id));
  };

  const visible = reminders.filter(r => !dismissed.has(r.id));
  if (visible.length === 0) return null;

  return (
    <View style={styles.container}>
      {visible.slice(0, 2).map((reminder) => (
        <Animated.View
          key={reminder.id}
          entering={FadeInDown.duration(400).springify().damping(18)}
          exiting={FadeOutUp.duration(300)}
          layout={LinearTransition.springify()}
        >
          <TouchableOpacity
            style={[styles.banner, { borderLeftColor: reminder.color }]}
            activeOpacity={0.8}
            onPress={() => handleTap(reminder)}
          >
            <View style={[styles.iconCircle, { backgroundColor: reminder.color + '18' }]}>
              <Ionicons name={reminder.icon as any} size={18} color={reminder.color} />
            </View>
            <View style={styles.bannerContent}>
              <Text style={styles.bannerTitle}>{reminder.title}</Text>
              <Text style={styles.bannerSubtitle} numberOfLines={1}>{reminder.subtitle}</Text>
            </View>
            <TouchableOpacity
              style={styles.dismissBtn}
              onPress={() => handleDismiss(reminder.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={14} color={Brand.textTertiary} />
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.screen,
    gap: 8,
    marginBottom: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Brand.surface,
    borderRadius: 16,
    padding: 14,
    gap: 12,
    borderLeftWidth: 3,
    shadowColor: '#7A6050',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerContent: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 14,
    fontFamily: Font.bold,
    color: Brand.text,
  },
  bannerSubtitle: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: Brand.textSecondary,
    marginTop: 1,
  },
  dismissBtn: {
    padding: 4,
  },
});

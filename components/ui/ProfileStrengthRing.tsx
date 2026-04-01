import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Brand, Font } from '../../constants/theme';
import Svg, { Circle } from 'react-native-svg';

interface ProfileStrengthRingProps {
  /** Profile fields present */
  fields: {
    name: boolean;
    bio: boolean;
    avatar: boolean;
    location: boolean;
    interests: boolean;
    hasStory: boolean;
    hasReview: boolean;
  };
  size?: number;
  children: React.ReactNode;
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  bio: 'Bio',
  avatar: 'Photo',
  location: 'City',
  interests: 'Interests',
  hasStory: 'First story',
  hasReview: 'First review',
};

export default function ProfileStrengthRing({
  fields,
  size = 96,
  children,
}: ProfileStrengthRingProps) {
  const entries = Object.entries(fields);
  const completed = entries.filter(([, v]) => v).length;
  const total = entries.length;
  const percent = completed / total;

  // Find next step to complete
  const nextStep = entries.find(([, v]) => !v);
  const nextLabel = nextStep ? FIELD_LABELS[nextStep[0]] : null;

  // Don't show ring if profile is 100%
  if (percent >= 1) {
    return <View style={styles.container}>{children}</View>;
  }

  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - percent);

  // Color transitions: grey → gold → bordeaux as you complete
  const ringColor = percent < 0.3
    ? Brand.textTertiary
    : percent < 0.6
      ? Brand.accent
      : percent < 0.85
        ? Brand.primaryLight
        : Brand.primary;

  return (
    <View style={styles.container}>
      <View style={[styles.ringWrapper, { width: size, height: size }]}>
        <Svg width={size} height={size} style={styles.svg}>
          {/* Background track */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="rgba(255,255,255,0.1)"
            strokeWidth={strokeWidth}
            fill="none"
          />
          {/* Progress ring */}
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ringColor}
            strokeWidth={strokeWidth}
            fill="none"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            origin={`${size / 2}, ${size / 2}`}
          />
        </Svg>
        <View style={styles.childrenWrap}>
          {children}
        </View>
      </View>

      {/* Prompt for next step */}
      {nextLabel && (
        <View style={styles.promptRow}>
          <Text style={styles.promptText}>
            Add {nextLabel.toLowerCase()} · {Math.round(percent * 100)}%
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  ringWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  childrenWrap: {
    // Avatar sits inside the ring
  },
  promptRow: {
    marginTop: 6,
  },
  promptText: {
    fontSize: 11,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.45)',
    letterSpacing: 0.3,
  },
});

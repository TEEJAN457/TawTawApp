import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Dimensions, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withSequence,
  withDelay,
  Easing,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius } from '../../constants/theme';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// ─── Reaction Types ───
const REACTIONS = [
  { id: 'camera', emoji: '📸', label: 'Capture', color: '#2B8A7F' },
  { id: 'fire', emoji: '🔥', label: 'Fire', color: '#FF6B35' },
  { id: 'heart', emoji: '❤️', label: 'Love', color: '#FF4466' },
  { id: 'laugh', emoji: '😂', label: 'Funny', color: '#FFD93D' },
  { id: 'clap', emoji: '👏', label: 'Applauds', color: '#C8942A' },
];

// ─── Single Floating Bubble ───
function ReactionBubble({
  emoji,
  startX,
  onDone,
}: {
  emoji: string;
  startX: number;
  onDone: () => void;
}) {
  const progress = useSharedValue(0);
  const scaleIn = useSharedValue(0);

  useEffect(() => {
    scaleIn.value = withSequence(
      withTiming(1.3, { duration: 150, easing: Easing.out(Easing.back(2)) }),
      withSpring(1, { damping: 8, stiffness: 200 })
    );
    progress.value = withTiming(1, {
      duration: 2800,
      easing: Easing.out(Easing.cubic),
    }, (finished) => {
      if (finished) runOnJS(onDone)();
    });
  }, []);

  const animStyle = useAnimatedStyle(() => {
    const translateY = interpolate(progress.value, [0, 1], [0, -SCREEN_H * 0.45], Extrapolation.CLAMP);
    const wobble = Math.sin(progress.value * Math.PI * 3) * 18;
    const opacity = interpolate(progress.value, [0, 0.2, 0.7, 1], [0, 1, 1, 0], Extrapolation.CLAMP);
    const scale = interpolate(progress.value, [0, 0.1, 0.8, 1], [0, 1, 1, 0.4], Extrapolation.CLAMP);

    return {
      transform: [
        { translateY },
        { translateX: wobble },
        { scale: scale * scaleIn.value },
      ],
      opacity,
    };
  });

  return (
    <ReAnimated.View style={[styles.bubble, { left: startX }, animStyle]}>
      <Text style={styles.bubbleEmoji}>{emoji}</Text>
    </ReAnimated.View>
  );
}

// ─── Premium Reaction Button ───
function ReactionButton({
  reaction,
  count,
  onPress,
}: {
  reaction: typeof REACTIONS[0];
  count: number;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const glowOpacity = useSharedValue(0);

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSequence(
      withTiming(0.7, { duration: 60 }),
      withSpring(1.25, { damping: 5, stiffness: 350 }),
      withSpring(1, { damping: 10, stiffness: 200 })
    );
    glowOpacity.value = withSequence(
      withTiming(1, { duration: 100 }),
      withTiming(0, { duration: 600 })
    );
    onPress();
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  return (
    <ReAnimated.View style={[styles.reactionBtnOuter, animStyle]}>
      <Pressable onPress={handlePress} style={styles.reactionBtn}>
        {/* Glow ring on press */}
        <ReAnimated.View
          style={[styles.reactionGlow, { shadowColor: reaction.color, backgroundColor: reaction.color + '15' }, glowStyle]}
          pointerEvents="none"
        />
        {/* Glass circle */}
        <View style={styles.reactionCircle}>
          <View style={styles.reactionCircleShine} pointerEvents="none" />
          <Text style={styles.reactionEmoji}>{reaction.emoji}</Text>
        </View>
        {/* Count + label */}
        <Text style={[styles.reactionCount, { color: reaction.color }]}>
          {count > 0 ? count : ''}
        </Text>
        <Text style={styles.reactionLabel}>{reaction.label}</Text>
      </Pressable>
    </ReAnimated.View>
  );
}

// ─── Main Overlay (legacy — kept for backward compat) ───
interface BubbleData {
  id: number;
  emoji: string;
  x: number;
}

export default function LiveReactionsOverlay({ visible = true }: { visible?: boolean }) {
  const [bubbles, setBubbles] = useState<BubbleData[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    REACTIONS.forEach((r) => {
      init[r.id] = Math.floor(Math.random() * 30) + 5;
    });
    return init;
  });
  const nextId = useRef(0);
  const autoTimer = useRef<ReturnType<typeof setInterval>>(undefined);

  const spawnBubble = useCallback((emoji: string) => {
    const id = nextId.current++;
    const x = SCREEN_W * (0.6 + Math.random() * 0.3);
    setBubbles((prev) => {
      const next = [...prev, { id, emoji, x }];
      return next.length > 10 ? next.slice(-10) : next;
    });
  }, []);

  const removeBubble = useCallback((id: number) => {
    setBubbles((prev) => prev.filter((b) => b.id !== id));
  }, []);

  useEffect(() => {
    if (!visible) return;
    autoTimer.current = setInterval(() => {
      const rand = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
      spawnBubble(rand.emoji);
      setCounts((prev) => ({ ...prev, [rand.id]: (prev[rand.id] || 0) + 1 }));
    }, 2500 + Math.random() * 3000);

    return () => {
      if (autoTimer.current) clearInterval(autoTimer.current);
    };
  }, [visible, spawnBubble]);

  const handleReact = useCallback((reaction: typeof REACTIONS[0]) => {
    spawnBubble(reaction.emoji);
    setTimeout(() => spawnBubble(reaction.emoji), 120);
    setTimeout(() => spawnBubble(reaction.emoji), 250);
    setCounts((prev) => ({ ...prev, [reaction.id]: (prev[reaction.id] || 0) + 1 }));
  }, [spawnBubble]);

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {bubbles.map((b) => (
        <ReactionBubble
          key={b.id}
          emoji={b.emoji}
          startX={b.x}
          onDone={() => removeBubble(b.id)}
        />
      ))}

      <View style={styles.barContainer} pointerEvents="box-none">
        <View style={styles.bar}>
          {REACTIONS.map((r) => (
            <ReactionButton
              key={r.id}
              reaction={r}
              count={counts[r.id] || 0}
              onPress={() => handleReact(r)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

// ─── LiveReactionCard — self-contained card with buttons + floating bubbles ───
export function LiveReactionCard() {
  const [bubbles, setBubbles] = useState<BubbleData[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    REACTIONS.forEach((r) => {
      init[r.id] = Math.floor(Math.random() * 30) + 5;
    });
    return init;
  });
  const nextId = useRef(0);
  const autoTimer = useRef<ReturnType<typeof setInterval>>(undefined);

  const spawnBubble = useCallback((emoji: string) => {
    const id = nextId.current++;
    // Random X within the card width (relative positioning)
    const x = 20 + Math.random() * (SCREEN_W - 100);
    setBubbles((prev) => {
      const next = [...prev, { id, emoji, x }];
      return next.length > 12 ? next.slice(-12) : next;
    });
  }, []);

  const removeBubble = useCallback((id: number) => {
    setBubbles((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // Auto-simulate reactions from "other users"
  useEffect(() => {
    autoTimer.current = setInterval(() => {
      const rand = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
      spawnBubble(rand.emoji);
      setCounts((prev) => ({ ...prev, [rand.id]: (prev[rand.id] || 0) + 1 }));
    }, 3000 + Math.random() * 3000);

    return () => {
      if (autoTimer.current) clearInterval(autoTimer.current);
    };
  }, [spawnBubble]);

  const handleReact = useCallback((reaction: typeof REACTIONS[0]) => {
    spawnBubble(reaction.emoji);
    setTimeout(() => spawnBubble(reaction.emoji), 100);
    setTimeout(() => spawnBubble(reaction.emoji), 220);
    setCounts((prev) => ({ ...prev, [reaction.id]: (prev[reaction.id] || 0) + 1 }));
  }, [spawnBubble]);

  return (
    <View style={cardStyles.container}>
      {/* Floating bubbles — positioned above the card, overflow visible */}
      <View style={cardStyles.bubblesLayer} pointerEvents="none">
        {bubbles.map((b) => (
          <ReactionBubble
            key={b.id}
            emoji={b.emoji}
            startX={b.x}
            onDone={() => removeBubble(b.id)}
          />
        ))}
      </View>

      {/* Reaction buttons row */}
      <View style={cardStyles.row}>
        {REACTIONS.map((r) => (
          <ReactionButton
            key={r.id}
            reaction={r}
            count={counts[r.id] || 0}
            onPress={() => handleReact(r)}
          />
        ))}
      </View>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'visible',
    zIndex: 50,
  },
  bubblesLayer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: SCREEN_H * 0.5,
    overflow: 'visible',
    zIndex: 51,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
  },
});

// ─── Compact Reaction Row (for cards — no bubbles) ───
export function ReactionRow({
  onReact,
}: {
  onReact?: (id: string) => void;
}) {
  const [counts, setCounts] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    REACTIONS.slice(0, 4).forEach((r) => {
      init[r.id] = Math.floor(Math.random() * 20) + 1;
    });
    return init;
  });

  const handlePress = (r: typeof REACTIONS[0]) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setCounts((prev) => ({ ...prev, [r.id]: (prev[r.id] || 0) + 1 }));
    onReact?.(r.id);
  };

  return (
    <View style={styles.compactRow}>
      {REACTIONS.slice(0, 4).map((r) => (
        <Pressable key={r.id} onPress={() => handlePress(r)} style={styles.compactBtn}>
          <Text style={styles.compactEmoji}>{r.emoji}</Text>
          <Text style={[styles.compactCount, { color: r.color }]}>{counts[r.id] || 0}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 300,
    zIndex: 100,
  },
  bubble: {
    position: 'absolute',
    bottom: 0,
    zIndex: 101,
  },
  bubbleEmoji: {
    fontSize: 30,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  barContainer: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(20,10,16,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  reactionBtnOuter: {
    alignItems: 'center',
  },
  reactionBtn: {
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  reactionGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 16,
    shadowOpacity: 0.8,
    elevation: 8,
  },
  reactionCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  reactionCircleShine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
  },
  reactionEmoji: {
    fontSize: 24,
  },
  reactionCount: {
    fontSize: 12,
    fontFamily: Font.bold,
    marginTop: 4,
  },
  reactionLabel: {
    fontSize: 9,
    fontFamily: Font.medium,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  compactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  compactEmoji: {
    fontSize: 14,
  },
  compactCount: {
    fontSize: 10,
    fontFamily: Font.bold,
  },
});

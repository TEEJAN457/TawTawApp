import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Tabs, useRouter } from 'expo-router';
import {
  View,
  Pressable,
  StyleSheet,
  Platform,
  Text,
  Dimensions,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { MotiView } from 'moti';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';
import { Brand, Font, Shadows, BorderRadius } from '../../constants/theme';
import { CATEGORIES } from '../../constants/categories';
import { CategoryIcon } from '../../components/icons/CategoryIcons';

const { width: SCREEN_W } = Dimensions.get('window');
const TAB_BAR_BOTTOM = Platform.OS === 'ios' ? 22 : 10;
const PANEL_W = SCREEN_W - 40;
const PANEL_H = 340;

const TAB_CONFIG: Record<string, { icon: string; iconFocused: string; label: string }> = {
  index:    { icon: 'home-outline',    iconFocused: 'home',    label: 'Radar'   },
  discover: { icon: 'compass-outline', iconFocused: 'compass', label: 'Discover' },
  create:   { icon: 'add',             iconFocused: 'add',     label: 'Create'  },
  requests: { icon: 'mail-outline',    iconFocused: 'mail',    label: 'Knocks'  },
  profile:  { icon: 'person-outline',  iconFocused: 'person',  label: 'Profile' },
};

const SPRING_SNAPPY = { damping: 20, stiffness: 200, mass: 0.5 };
const SPRING_SMOOTH = { damping: 24, stiffness: 120, mass: 0.6 };
const SPRING_PANEL  = { damping: 20, stiffness: 130, mass: 0.7 };
const SPRING_BOUNCE = { damping: 12, stiffness: 180, mass: 0.4 };

// ─── Animated Tab Item ───────────────────────────────────────────────────────
function AnimatedTab({
  route, isFocused, onPress,
}: {
  route: { key: string; name: string }; isFocused: boolean; onPress: () => void;
}) {
  const config  = TAB_CONFIG[route.name] || TAB_CONFIG.index;
  const pressed = useSharedValue(1);
  const focus   = useSharedValue(isFocused ? 1 : 0);
  const glow    = useSharedValue(isFocused ? 1 : 0);
  // Scale bounce on focus change
  const bounce  = useSharedValue(1);

  useEffect(() => {
    focus.value  = withSpring(isFocused ? 1 : 0, SPRING_SMOOTH);
    glow.value   = withTiming(isFocused ? 1 : 0, { duration: 400, easing: Easing.out(Easing.cubic) });
    if (isFocused) {
      // Snappy bounce on activation
      bounce.value = withSequence(
        withSpring(1.18, SPRING_BOUNCE),
        withSpring(1,    SPRING_SNAPPY),
      );
    }
  }, [isFocused]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressed.value * bounce.value }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(focus.value, [0, 1], [1, -2], Extrapolation.CLAMP) },
      { scale:      interpolate(focus.value, [0, 1], [0.9, 1.1], Extrapolation.CLAMP) },
    ],
  }));

  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(focus.value, [0, 0.5, 1], [0.5, 0.75, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(focus.value, [0, 1], [2, 0], Extrapolation.CLAMP) },
      { scale:      interpolate(focus.value, [0, 1], [0.9, 1], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <Pressable
      key={route.key}
      onPressIn={() => { pressed.value = withTiming(0.9, { duration: 80 }); }}
      onPressOut={() => { pressed.value = withSpring(1, SPRING_SNAPPY); }}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.selectionAsync();
        onPress();
      }}
      style={st.tab}
      accessibilityRole="tab"
      accessibilityLabel={config.label}
      accessibilityState={{ selected: isFocused }}
    >
      <ReAnimated.View style={[st.tabInner, containerStyle]}>
        {/* Active tab: gradient-tinted pill instead of plain white */}
        {isFocused && (
          <>
            <View style={st.tabActivePill} />
            <LinearGradient
              colors={[Brand.primary + '22', Brand.primaryLight + '14', 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 9999 }]}
              pointerEvents="none"
            />
          </>
        )}

        <ReAnimated.View style={iconStyle}>
          <Ionicons
            name={(isFocused ? config.iconFocused : config.icon) as any}
            size={22}
            color={isFocused ? '#1a1a1a' : 'rgba(180,174,174,1)'}
          />
        </ReAnimated.View>

        <ReAnimated.Text
          style={[
            st.tabLabel,
            { color: isFocused ? '#1a1a1a' : 'rgba(180,174,174,1)' },
            isFocused && st.tabLabelActive,
            labelStyle as any,
          ]}
        >
          {config.label}
        </ReAnimated.Text>
      </ReAnimated.View>
    </Pressable>
  );
}

// ─── Quick Category Card ─────────────────────────────────────────────────────
function QuickCategoryCard({
  category, index, open, onSelect,
}: {
  category: typeof CATEGORIES[0]; index: number; open: SharedValue<number>; onSelect: (id: string) => void;
}) {
  const pressed   = useSharedValue(1);
  const shimmer   = useSharedValue(0);

  // Launch shimmer sweep on mount
  useEffect(() => {
    const id = setTimeout(() => {
      shimmer.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 0 }),
          withTiming(0, { duration: 2200 }), // idle gap
        ),
        -1,
        false,
      );
    }, index * 180);
    return () => clearTimeout(id);
  }, []);

  const cardStyle = useAnimatedStyle(() => {
    const delay    = 0.15 + index * 0.07;
    const progress = interpolate(open.value, [delay, delay + 0.4], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [
        { scale:      interpolate(progress, [0, 0.6, 1], [0.6, 1.04, 1]) },
        { translateY: interpolate(progress, [0, 1], [30, 0]) },
      ],
    };
  });

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressed.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity:   interpolate(shimmer.value, [0, 0.4, 1], [0, 0.35, 0]),
    transform: [{ translateX: interpolate(shimmer.value, [0, 1], [-60, 60]) }],
  }));

  return (
    <ReAnimated.View style={[st.qcCardWrap, cardStyle]}>
      <Pressable
        onPressIn={() => { pressed.value = withTiming(0.92, { duration: 80 }); }}
        onPressOut={() => { pressed.value = withSpring(1, SPRING_SNAPPY); }}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onSelect(category.id);
        }}
        accessibilityRole="button"
        accessibilityLabel={`Create ${category.label} story`}
      >
        <ReAnimated.View style={pressStyle}>
          <View style={st.qcCard}>
            {/* Category tint gradient */}
            <LinearGradient
              colors={[category.color + '30', category.color + '18', category.color + '10']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Top shine */}
            <LinearGradient
              colors={['rgba(255,255,255,0.10)', 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.5 }}
              style={[StyleSheet.absoluteFill, { height: '50%' }]}
              pointerEvents="none"
            />
            {/* Shimmer sweep */}
            <ReAnimated.View
              style={[st.qcShimmer, shimmerStyle]}
              pointerEvents="none"
            />
            {/* Rim */}
            <View style={st.qcCardRim} pointerEvents="none" />
            {/* Icon — slightly larger */}
            <View style={[st.qcIconWrap, { backgroundColor: category.color + '35' }]}>
              <CategoryIcon category={category.id} size={30} color="#FFF" />
            </View>
            <Text style={st.qcLabel}>{category.label}</Text>
          </View>
        </ReAnimated.View>
      </Pressable>
    </ReAnimated.View>
  );
}

// ─── Create Button ───────────────────────────────────────────────────────────
function AnimatedCreateButton({
  route, onPress, menuOpen, onToggleMenu,
}: {
  route: { key: string }; onPress: () => void; menuOpen: SharedValue<number>; onToggleMenu: () => void;
}) {
  const pressed        = useSharedValue(1);
  const breatheScale   = useSharedValue(1);
  const breatheOpacity = useSharedValue(0.28);
  const longPressTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const didLongPress   = useRef(false);
  const hapticStage    = useRef(0);
  const hapticTimer1   = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hapticTimer2   = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Idle breathing glow — runs continuously
  useEffect(() => {
    breatheScale.value = withRepeat(
      withSequence(
        withTiming(1.55, { duration: 1600, easing: Easing.inOut(Easing.sine) }),
        withTiming(1,    { duration: 1600, easing: Easing.inOut(Easing.sine) }),
      ),
      -1,
      false,
    );
    breatheOpacity.value = withRepeat(
      withSequence(
        withTiming(0.18, { duration: 1600, easing: Easing.inOut(Easing.sine) }),
        withTiming(0.32, { duration: 1600, easing: Easing.inOut(Easing.sine) }),
      ),
      -1,
      false,
    );
  }, []);

  const handlePressIn = () => {
    didLongPress.current = false;
    hapticStage.current  = 0;
    pressed.value = withTiming(0.88, { duration: 120 });

    // Haptic escalation: light → medium → heavy
    hapticTimer1.current = setTimeout(() => {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      hapticStage.current = 1;
    }, 150);
    hapticTimer2.current = setTimeout(() => {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      hapticStage.current = 2;
    }, 300);

    longPressTimer.current = setTimeout(() => {
      didLongPress.current = true;
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      onToggleMenu();
    }, 420);
  };

  const handlePressOut = () => {
    if (longPressTimer.current)  clearTimeout(longPressTimer.current);
    if (hapticTimer1.current)    clearTimeout(hapticTimer1.current);
    if (hapticTimer2.current)    clearTimeout(hapticTimer2.current);
    pressed.value = withSpring(1, SPRING_SNAPPY);
  };

  const handlePress = () => {
    if (didLongPress.current) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const btnStyle = useAnimatedStyle(() => {
    const rot   = interpolate(menuOpen.value, [0, 1], [0, 135]);
    const scale = interpolate(menuOpen.value, [0, 0.5, 1], [1, 1.12, 1.05]);
    return {
      transform: [
        { scale:  pressed.value * scale },
        { rotate: `${rot}deg` },
      ],
    };
  });

  // Static glow (menu-open intensity) — combined with breathing below
  const staticGlowStyle = useAnimatedStyle(() => ({
    opacity:   interpolate(menuOpen.value, [0, 1], [0, 0.55]),
    transform: [{ scale: interpolate(menuOpen.value, [0, 1], [1, 2.0]) }],
  }));

  // Breathing glow ring — suppressed when menu is open
  const breatheStyle = useAnimatedStyle(() => ({
    opacity:   breatheOpacity.value * interpolate(menuOpen.value, [0, 0.4], [1, 0], Extrapolation.CLAMP),
    transform: [{ scale: breatheScale.value }],
  }));

  // Pulse ring — visible when menu is open
  const pulseStyle = useAnimatedStyle(() => ({
    opacity:   interpolate(menuOpen.value, [0, 0.5, 1], [0, 0, 0.4]),
    transform: [{ scale: interpolate(menuOpen.value, [0, 0.5, 1], [1, 1, 2.2]) }],
  }));

  return (
    <Pressable
      key={route.key}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={st.createWrapper}
      accessibilityRole="tab"
      accessibilityLabel="Create new story, long press for quick categories"
    >
      {/* Breathing glow ring (idle) */}
      <ReAnimated.View style={[st.createBreathRing, breatheStyle]} />
      {/* Menu-open static glow */}
      <ReAnimated.View style={[st.createGlow, staticGlowStyle]} />
      {/* Pulse ring (menu open) */}
      <ReAnimated.View style={[st.createPulse, pulseStyle]} />

      <ReAnimated.View style={btnStyle}>
        <LinearGradient
          colors={[Brand.primaryLight, Brand.primary, Brand.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={st.createButton}
        >
          <View style={st.createShine} pointerEvents="none" />
          <View style={st.createRim}   pointerEvents="none" />
          <Ionicons name="add" size={28} color="#FFF" />
        </LinearGradient>
      </ReAnimated.View>
    </Pressable>
  );
}

// ─── Tab Bar + Quick Create Panel ────────────────────────────────────────────
function CustomTabBar({
  state, navigation, menuOpen, onToggleMenu, onSelectCategory,
}: BottomTabBarProps & {
  menuOpen: SharedValue<number>;
  onToggleMenu: () => void;
  onSelectCategory: (id: string) => void;
}) {
  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(menuOpen.value, [0, 1], [0, 1]),
    pointerEvents: menuOpen.value > 0.05 ? 'auto' as const : 'none' as const,
  }));

  const panelStyle = useAnimatedStyle(() => {
    const progress = menuOpen.value;
    return {
      opacity: interpolate(progress, [0, 0.3], [0, 1], Extrapolation.CLAMP),
      transform: [
        { translateY: interpolate(progress, [0, 1], [60, 0]) },
        { scale:      interpolate(progress, [0, 0.2, 1], [0.85, 0.95, 1]) },
      ],
    };
  });

  const titleStyle = useAnimatedStyle(() => {
    const progress = interpolate(menuOpen.value, [0.1, 0.5], [0, 1], Extrapolation.CLAMP);
    return {
      opacity:   progress,
      transform: [{ translateY: interpolate(progress, [0, 1], [10, 0]) }],
    };
  });

  // Accent line shimmer animation (MotiView — declarative)
  const accentShimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(menuOpen.value, [0.3, 0.7], [0.5, 1.0], Extrapolation.CLAMP),
  }));

  return (
    <>
      {/* ── Fullscreen overlay with blur ── */}
      <ReAnimated.View style={[st.overlay, overlayStyle]}>
        <TouchableWithoutFeedback onPress={onToggleMenu}>
          <View style={StyleSheet.absoluteFill}>
            {Platform.OS !== 'web' ? (
              <BlurView
                intensity={22}
                tint="dark"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            {/* Dark tint on top of blur for better contrast */}
            <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8, 3, 6, 0.60)' }]} />
          </View>
        </TouchableWithoutFeedback>

        {/* ── Liquid Glass Panel ── */}
        <ReAnimated.View style={[st.panel, panelStyle]}>
          {/* Deeper glass base */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(34, 16, 26, 0.72)', borderRadius: 28 }]} />
          {/* Glass sheen gradient */}
          <LinearGradient
            colors={['rgba(255,230,220,0.06)', 'rgba(255,200,180,0.03)', 'rgba(46,42,42,0.06)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 28 }]}
            pointerEvents="none"
          />
          {/* Top highlight strip */}
          <LinearGradient
            colors={['rgba(255,240,230,0.10)', 'transparent']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, { height: 56, borderTopLeftRadius: 28, borderTopRightRadius: 28 }]}
            pointerEvents="none"
          />
          {/* Rim border */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                borderRadius: 28, borderWidth: 1,
                borderTopColor:    'rgba(255,220,200,0.28)',
                borderLeftColor:   'rgba(255,200,180,0.14)',
                borderRightColor:  'rgba(255,200,180,0.14)',
                borderBottomColor: 'rgba(46,42,42,0.05)',
              },
            ]}
            pointerEvents="none"
          />

          {/* Panel content */}
          <View style={st.panelContent}>
            <ReAnimated.View style={titleStyle}>
              <View style={st.panelTitleRow}>
                {/* Animated accent line */}
                <ReAnimated.View style={accentShimmerStyle}>
                  <MotiView
                    from={{ scaleY: 0.4, opacity: 0.6 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    transition={{ type: 'spring', damping: 14, stiffness: 160, delay: 300 }}
                  >
                    <LinearGradient
                      colors={[Brand.primaryLight, Brand.accent]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0, y: 1 }}
                      style={st.panelAccentLine}
                    />
                  </MotiView>
                </ReAnimated.View>
                <Text style={st.panelTitle}>Quick Create</Text>
              </View>
              <Text style={st.panelSubtitle}>What would you like to share?</Text>
            </ReAnimated.View>

            <View style={st.qcGrid}>
              {CATEGORIES.map((cat, i) => (
                <QuickCategoryCard
                  key={cat.id}
                  category={cat}
                  index={i}
                  open={menuOpen}
                  onSelect={onSelectCategory}
                />
              ))}
            </View>

            <View style={st.panelHandle}>
              <View style={st.panelHandleBar} />
            </View>
          </View>
        </ReAnimated.View>
      </ReAnimated.View>

      {/* ── Floating Glass Tab Bar ── */}
      <View style={st.tabBarContainer}>
        <View style={st.tabBarPill}>
          {/* Glass base fill */}
          <View style={st.tabBarGlass}>
            <View style={[StyleSheet.absoluteFill, {
              backgroundColor: 'rgba(22, 21, 21, 0.78)',
              borderRadius: 9999,
            }]} />
          </View>
          {/* Inner top shine — enhanced 3-stop gradient */}
          <LinearGradient
            colors={[
              'rgba(255,255,255,0.10)',
              'rgba(255,255,255,0.04)',
              'transparent',
            ]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, { height: 28, borderTopLeftRadius: 9999, borderTopRightRadius: 9999 }]}
            pointerEvents="none"
          />
          {/* Top reflection line */}
          <View style={st.tabBarTopReflection}>
            <LinearGradient
              colors={['transparent', 'rgba(255,255,255,0.22)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: '72%', height: 1, alignSelf: 'center' }}
            />
          </View>
          {/* Border */}
          <View style={st.tabBarBorder} />

          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const isCreate  = route.name === 'create';
            const onPress   = () => {
              const event = navigation.emit({
                type: 'tabPress', target: route.key, canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
            };
            if (isCreate) {
              return (
                <AnimatedCreateButton
                  key={route.key}
                  route={route}
                  onPress={onPress}
                  menuOpen={menuOpen}
                  onToggleMenu={onToggleMenu}
                />
              );
            }
            return (
              <AnimatedTab
                key={route.key}
                route={route}
                isFocused={isFocused}
                onPress={onPress}
              />
            );
          })}
        </View>
      </View>
    </>
  );
}

// ─── Root Layout ─────────────────────────────────────────────────────────────
export default function TabsLayout() {
  const router   = useRouter();
  const menuOpen = useSharedValue(0);
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = useCallback(() => {
    const opening = !isOpen;
    setIsOpen(opening);
    menuOpen.value = withSpring(opening ? 1 : 0, SPRING_PANEL);
  }, [isOpen]);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
    menuOpen.value = withSpring(0, { damping: 22, stiffness: 180, mass: 0.5 });
  }, []);

  const handleSelectCategory = useCallback((categoryId: string) => {
    closeMenu();
    setTimeout(() => {
      router.push({ pathname: '/(tabs)/create', params: { category: categoryId } });
    }, 200);
  }, []);

  return (
    <Tabs
      tabBar={(props) => (
        <CustomTabBar
          {...props}
          menuOpen={menuOpen}
          onToggleMenu={toggleMenu}
          onSelectCategory={handleSelectCategory}
        />
      )}
      screenOptions={{
        headerShown: false,
        animation: 'none',
        lazy: true,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: '#2A1520' },
      }}
    >
      <Tabs.Screen name="index"    options={{ title: 'Home'     }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover' }} />
      <Tabs.Screen name="create"   options={{ title: 'Create'   }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests' }} />
      <Tabs.Screen name="profile"  options={{ title: 'Profile'  }} />
    </Tabs>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════════════════════════════════════════
const st = StyleSheet.create({
  // ── Tab bar ──────────────────────────────────────────────────────────────
  tabBarContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingBottom: TAB_BAR_BOTTOM,
  },
  tabBarPill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    marginHorizontal: 16, marginBottom: 6, height: 66, borderRadius: 9999,
    // More dramatic floating shadow for premium depth
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.52,
    shadowRadius: 48,
    elevation: 30,
  },
  tabBarGlass: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  tabBarTopReflection: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 1,
    alignItems: 'center', justifyContent: 'center',
    zIndex: 2,
  },
  tabBarBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },

  // ── Tab item ─────────────────────────────────────────────────────────────
  tab: {
    alignItems: 'center', justifyContent: 'center',
    flex: 1, height: '100%', zIndex: 1,
  },
  tabInner: {
    alignItems: 'center', justifyContent: 'center', gap: 2,
    position: 'relative', paddingHorizontal: 12, paddingVertical: 6,
  },
  tabActivePill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(244, 244, 245, 0.96)',
    borderRadius: 9999,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  tabLabel: {
    fontSize: 10,
    fontFamily: Font.medium,
    marginTop: 2,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  tabLabelActive: { fontFamily: Font.bold },

  // ── Create button ─────────────────────────────────────────────────────────
  createWrapper: {
    alignItems: 'center', justifyContent: 'center',
    zIndex: 2, width: 60, height: 60, marginTop: -18,
  },
  // Breathing idle glow ring
  createBreathRing: {
    position: 'absolute',
    width: 54, height: 54, borderRadius: 27,
    backgroundColor: Brand.primary,
    opacity: 0.28,
  },
  createGlow: {
    position: 'absolute',
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: Brand.primary,
    opacity: 0.3,
  },
  createPulse: {
    position: 'absolute',
    width: 54, height: 54, borderRadius: 27,
    borderWidth: 2, borderColor: Brand.primaryLight,
  },
  createButton: {
    width: 54, height: 54, borderRadius: 27,
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  createShine: {
    position: 'absolute', top: 1, left: 4, right: 4, height: '40%',
    borderTopLeftRadius: 27, borderTopRightRadius: 27,
    borderBottomLeftRadius: 18, borderBottomRightRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  createRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 27, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },

  // ── Overlay ───────────────────────────────────────────────────────────────
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 50 },

  // ── Liquid Glass Panel ────────────────────────────────────────────────────
  panel: {
    position: 'absolute',
    bottom: TAB_BAR_BOTTOM + 6 + 70 + 16,
    left: 20, right: 20,
    height: PANEL_H,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: 'rgba(0,0,0,0.7)',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 1,
    shadowRadius: 48,
    elevation: 35,
  },
  panelContent: {
    flex: 1, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12,
  },
  panelTitleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4,
  },
  panelAccentLine: {
    width: 3, height: 26, borderRadius: 2,
  },
  panelTitle: {
    // Slightly larger, uses display serif for editorial premium feel
    fontSize: 26, fontFamily: Font.displayBold, color: '#F5EDE8', letterSpacing: -0.4,
  },
  panelSubtitle: {
    fontSize: 14, fontFamily: Font.regular,
    color: 'rgba(245,237,232,0.42)',
    marginBottom: 18, marginLeft: 13,
  },
  panelHandle: {
    alignItems: 'center', paddingTop: 8,
  },
  panelHandleBar: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,240,230,0.15)',
  },

  // ── Quick Create Grid (2×3) ───────────────────────────────────────────────
  qcGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  qcCardWrap: {
    width: '31%',
  },
  qcCard: {
    aspectRatio: 0.82,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,240,230,0.07)',
  },
  qcShimmer: {
    position: 'absolute',
    top: 0, bottom: 0,
    width: 40,
    backgroundColor: 'rgba(255,255,255,0.18)',
    transform: [{ skewX: '-18deg' }],
  },
  qcCardRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    borderWidth: 1,
    borderTopColor:    'rgba(255,240,230,0.28)',
    borderLeftColor:   'rgba(255,230,210,0.14)',
    borderRightColor:  'rgba(255,230,210,0.14)',
    borderBottomColor: 'rgba(46,42,42,0.04)',
  },
  qcIconWrap: {
    width: 50, height: 50, borderRadius: 25,
    borderWidth: 1, borderColor: 'rgba(255,240,230,0.20)',
    alignItems: 'center', justifyContent: 'center',
  },
  qcLabel: {
    fontSize: 12, fontFamily: Font.bold,
    color: '#F5EDE8',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});

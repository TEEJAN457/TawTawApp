import React, { useEffect, useState, useCallback } from 'react';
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

import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  Easing,
  interpolate,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';
import { Brand, Font, Shadows, BorderRadius } from '../../constants/theme';
import { CATEGORIES } from '../../constants/categories';
import { CategoryIcon } from '../../components/icons/CategoryIcons';
// LiquidGlassView available for dev builds — using simple glass for Expo Go compatibility

const { width: SCREEN_W } = Dimensions.get('window');
const TAB_BAR_BOTTOM = Platform.OS === 'ios' ? 22 : 10;
const PANEL_W = SCREEN_W - 40;
const PANEL_H = 340;

const TAB_CONFIG: Record<string, { icon: string; iconFocused: string; label: string }> = {
  index: { icon: 'home-outline', iconFocused: 'home', label: 'Radar' },
  discover: { icon: 'compass-outline', iconFocused: 'compass', label: 'Discover' },
  create: { icon: 'add', iconFocused: 'add', label: 'Create' },
  requests: { icon: 'mail-outline', iconFocused: 'mail', label: 'Knocks' },
  profile: { icon: 'person-outline', iconFocused: 'person', label: 'Profile' },
};

const SPRING_SNAPPY = { damping: 20, stiffness: 200, mass: 0.5 };
const SPRING_SMOOTH = { damping: 24, stiffness: 120, mass: 0.6 };
const SPRING_PANEL = { damping: 20, stiffness: 130, mass: 0.7 };

// ─── Animated Tab Item ───
function AnimatedTab({
  route, isFocused, onPress,
}: {
  route: { key: string; name: string }; isFocused: boolean; onPress: () => void;
}) {
  const config = TAB_CONFIG[route.name] || TAB_CONFIG.index;
  const pressed = useSharedValue(1);
  const focus = useSharedValue(isFocused ? 1 : 0);
  const glow = useSharedValue(isFocused ? 1 : 0);

  useEffect(() => {
    focus.value = withSpring(isFocused ? 1 : 0, SPRING_SMOOTH);
    glow.value = withTiming(isFocused ? 1 : 0, { duration: 400, easing: Easing.out(Easing.cubic) });
  }, [isFocused]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressed.value }],
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(focus.value, [0, 1], [1, -2], Extrapolation.CLAMP) },
      { scale: interpolate(focus.value, [0, 1], [0.9, 1.1], Extrapolation.CLAMP) },
    ],
  }));
  const labelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(focus.value, [0, 0.5, 1], [0.4, 0.7, 1], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(focus.value, [0, 1], [2, 0], Extrapolation.CLAMP) },
      { scale: interpolate(focus.value, [0, 1], [0.9, 1], Extrapolation.CLAMP) },
    ],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0, 0.6], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(glow.value, [0, 1], [0.3, 1], Extrapolation.CLAMP) }],
  }));
  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: interpolate(focus.value, [0, 1], [0, 1], Extrapolation.CLAMP) }],
    opacity: focus.value,
  }));

  return (
    <Pressable
      key={route.key}
      onPressIn={() => { pressed.value = withTiming(0.9, { duration: 80 }); }}
      onPressOut={() => { pressed.value = withSpring(1, SPRING_SNAPPY); }}
      onPress={() => { if (Platform.OS !== 'web') Haptics.selectionAsync(); onPress(); }}
      style={st.tab}
      accessibilityRole="tab"
      accessibilityLabel={config.label}
      accessibilityState={{ selected: isFocused }}
    >
      <ReAnimated.View style={[st.tabInner, containerStyle]}>
        {/* Active tab: solid bright pill with dark text */}
        {isFocused && <View style={st.tabActivePill} />}

        <ReAnimated.View style={iconStyle}>
          <Ionicons
            name={(isFocused ? config.iconFocused : config.icon) as any}
            size={22}
            color={isFocused ? '#1a1a1a' : 'rgba(161,161,170,1)'}
          />
        </ReAnimated.View>
        <Text style={[
          st.tabLabel,
          { color: isFocused ? '#1a1a1a' : 'rgba(161,161,170,1)' },
          isFocused && st.tabLabelActive,
        ]}>
          {config.label}
        </Text>
      </ReAnimated.View>
    </Pressable>
  );
}

// ─── Quick Create Panel Item ───
function QuickCategoryCard({
  category, index, open, onSelect,
}: {
  category: typeof CATEGORIES[0]; index: number; open: SharedValue<number>; onSelect: (id: string) => void;
}) {
  const pressed = useSharedValue(1);

  const cardStyle = useAnimatedStyle(() => {
    const delay = 0.15 + index * 0.07;
    const progress = interpolate(open.value, [delay, delay + 0.4], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [
        { scale: interpolate(progress, [0, 0.6, 1], [0.6, 1.04, 1]) },
        { translateY: interpolate(progress, [0, 1], [30, 0]) },
      ],
    };
  });

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressed.value }],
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
            {/* Glass base with category tint */}
            <LinearGradient
              colors={[category.color + '30', category.color + '18', category.color + '10']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Top shine */}
            <LinearGradient
              colors={['rgba(46,42,42,0.18)', 'transparent']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.5 }}
              style={[StyleSheet.absoluteFill, { height: '50%' }]}
              pointerEvents="none"
            />
            {/* Rim */}
            <View style={st.qcCardRim} pointerEvents="none" />
            {/* Icon */}
            <View style={[st.qcIconWrap, { backgroundColor: category.color + '35' }]}>
              <CategoryIcon category={category.id} size={26} color="#FFF" />
            </View>
            <Text style={st.qcLabel}>{category.label}</Text>
          </View>
        </ReAnimated.View>
      </Pressable>
    </ReAnimated.View>
  );
}

// ─── Create Button ───
function AnimatedCreateButton({
  route, onPress, menuOpen, onToggleMenu,
}: {
  route: { key: string }; onPress: () => void; menuOpen: SharedValue<number>; onToggleMenu: () => void;
}) {
  const pressed = useSharedValue(1);
  const longPressTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const didLongPress = React.useRef(false);

  const handlePressIn = () => {
    didLongPress.current = false;
    pressed.value = withTiming(0.88, { duration: 120 });
    longPressTimer.current = setTimeout(() => {
      didLongPress.current = true;
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      onToggleMenu();
    }, 400);
  };

  const handlePressOut = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    pressed.value = withSpring(1, SPRING_SNAPPY);
  };

  const handlePress = () => {
    if (didLongPress.current) return;
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const btnStyle = useAnimatedStyle(() => {
    const rot = interpolate(menuOpen.value, [0, 1], [0, 135]);
    const scale = interpolate(menuOpen.value, [0, 0.5, 1], [1, 1.12, 1.05]);
    return {
      transform: [
        { scale: pressed.value * scale },
        { rotate: `${rot}deg` },
      ],
    };
  });

  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(menuOpen.value, [0, 1], [0.3, 0.8]),
    transform: [{ scale: interpolate(menuOpen.value, [0, 1], [1, 1.8]) }],
  }));

  // Pulse ring when menu is open
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(menuOpen.value, [0, 0.5, 1], [0, 0, 0.4]),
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
      <ReAnimated.View style={[st.createPulse, pulseStyle]} />
      <ReAnimated.View style={[st.createGlow, glowStyle]} />
      <ReAnimated.View style={btnStyle}>
        <LinearGradient
          colors={[Brand.primaryLight, Brand.primary, Brand.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={st.createButton}
        >
          <View style={st.createShine} pointerEvents="none" />
          <View style={st.createRim} pointerEvents="none" />
          <Ionicons name="add" size={28} color="#FFF" />
        </LinearGradient>
      </ReAnimated.View>
    </Pressable>
  );
}

// ─── Tab Bar with Quick Create Panel ───
function CustomTabBar({ state, navigation, menuOpen, onToggleMenu, onSelectCategory }: BottomTabBarProps & {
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
        { scale: interpolate(progress, [0, 0.2, 1], [0.85, 0.95, 1]) },
      ],
    };
  });

  const titleStyle = useAnimatedStyle(() => {
    const progress = interpolate(menuOpen.value, [0.1, 0.5], [0, 1], Extrapolation.CLAMP);
    return {
      opacity: progress,
      transform: [{ translateY: interpolate(progress, [0, 1], [10, 0]) }],
    };
  });

  return (
    <>
      {/* ── Fullscreen overlay ── */}
      <ReAnimated.View style={[st.overlay, overlayStyle]}>
        <TouchableWithoutFeedback onPress={onToggleMenu}>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10, 5, 8, 0.7)' }]} />
        </TouchableWithoutFeedback>

        {/* ── Liquid Glass Panel ── */}
        <ReAnimated.View style={[st.panel, panelStyle]}>
          {/* Glass panel background */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(40, 20, 32, 0.55)', borderRadius: 28 }]} />
          <LinearGradient
            colors={['rgba(46,42,42,0.10)', 'rgba(46,42,42,0.04)', 'rgba(46,42,42,0.06)']}
            style={[StyleSheet.absoluteFill, { borderRadius: 28 }]}
            pointerEvents="none"
          />
          <View style={[StyleSheet.absoluteFill, { borderRadius: 28, borderWidth: 1, borderTopColor: 'rgba(46,42,42,0.25)', borderLeftColor: 'rgba(46,42,42,0.12)', borderRightColor: 'rgba(46,42,42,0.12)', borderBottomColor: 'rgba(46,42,42,0.05)' }]} pointerEvents="none" />

          {/* Content */}
          <View style={st.panelContent}>
            <ReAnimated.View style={titleStyle}>
              <View style={st.panelTitleRow}>
                <LinearGradient
                  colors={[Brand.primaryLight, Brand.accent]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 0, y: 1 }}
                  style={st.panelAccentLine}
                />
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

      {/* ── Liquid Glass Tab Bar ── */}
      <View style={st.tabBarContainer}>
        <View style={st.tabBarPill}>
          {/* Glass material */}
          <View style={st.tabBarGlass}>
            <View style={[StyleSheet.absoluteFill, {
              backgroundColor: 'rgba(23, 23, 23, 0.70)',
              borderRadius: 9999,
            }]} />
          </View>
          {/* Top reflection line */}
          <View style={st.tabBarTopReflection}>
            <LinearGradient
              colors={['transparent', 'rgba(46,42,42,0.20)', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ width: '80%', height: 1, alignSelf: 'center' }}
            />
          </View>
          {/* Border */}
          <View style={st.tabBarBorder} />
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const isCreate = route.name === 'create';
            const onPress = () => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!isFocused && !event.defaultPrevented) navigation.navigate(route.name);
            };
            if (isCreate) {
              return <AnimatedCreateButton key={route.key} route={route} onPress={onPress} menuOpen={menuOpen} onToggleMenu={onToggleMenu} />;
            }
            return <AnimatedTab key={route.key} route={route} isFocused={isFocused} onPress={onPress} />;
          })}
        </View>
      </View>
    </>
  );
}

export default function TabsLayout() {
  const router = useRouter();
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
        <CustomTabBar {...props} menuOpen={menuOpen} onToggleMenu={toggleMenu} onSelectCategory={handleSelectCategory} />
      )}
      screenOptions={{
        headerShown: false,
        animation: 'none',
        lazy: true,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: Brand.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover' }} />
      <Tabs.Screen name="create" options={{ title: 'Create' }} />
      <Tabs.Screen name="requests" options={{ title: 'Requests' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

// ═══════════════════════════════════════════
// STYLES
// ═══════════════════════════════════════════
const st = StyleSheet.create({
  // ── Tab bar ──
  tabBarContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingBottom: TAB_BAR_BOTTOM,
  },
  tabBarPill: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
    marginHorizontal: 16, marginBottom: 6, height: 66, borderRadius: 9999,
    // Deep floating shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.4,
    shadowRadius: 40,
    elevation: 25,
  },
  tabBarGlass: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 9999,
    overflow: 'hidden',
  },
  tabBarTopReflection: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  tabBarBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: 'rgba(46,42,42,0.10)',
  },

  // ── Tab ──
  tab: { alignItems: 'center', justifyContent: 'center', flex: 1, height: '100%', zIndex: 1 },
  tabInner: {
    alignItems: 'center', justifyContent: 'center', gap: 2,
    position: 'relative', paddingHorizontal: 12, paddingVertical: 6,
  },
  tabActivePill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(244, 244, 245, 0.95)',
    borderRadius: 9999,
    shadowColor: '#fff',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  tabLabel: {
    fontSize: 9, fontFamily: Font.medium, marginTop: 2,
    textTransform: 'uppercase' as const, letterSpacing: 0.5,
  },
  tabLabelActive: { fontFamily: Font.bold },

  // ── Create button ──
  createWrapper: { alignItems: 'center', justifyContent: 'center', zIndex: 2, width: 60, height: 60, marginTop: -18 },
  createGlow: { position: 'absolute', width: 60, height: 60, borderRadius: 30, backgroundColor: Brand.primary, opacity: 0.3 },
  createPulse: { position: 'absolute', width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: Brand.primaryLight },
  createButton: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  createShine: {
    position: 'absolute', top: 1, left: 4, right: 4, height: '40%',
    borderTopLeftRadius: 27, borderTopRightRadius: 27, borderBottomLeftRadius: 18, borderBottomRightRadius: 18,
    backgroundColor: 'rgba(46,42,42,0.15)',
  },
  createRim: { ...StyleSheet.absoluteFillObject, borderRadius: 27, borderWidth: 1, borderColor: 'rgba(46,42,42,0.15)' },

  // ── Overlay ──
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 50 },

  // ── Liquid Glass Panel ──
  panel: {
    position: 'absolute',
    bottom: TAB_BAR_BOTTOM + 6 + 70 + 16,
    left: 20, right: 20,
    height: PANEL_H,
    borderRadius: 28,
    overflow: 'hidden',
    // Floating shadow — colored for depth
    shadowColor: 'rgba(0,0,0,0.6)',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 1,
    shadowRadius: 40,
    elevation: 30,
  },
  panelBg: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    overflow: 'hidden',
    // This is the "frosted" base on Android — slightly tinted
    backgroundColor: 'rgba(40, 20, 32, 0.55)',
  },
  panelRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    borderWidth: 1,
    borderTopColor: 'rgba(46,42,42,0.30)',
    borderLeftColor: 'rgba(46,42,42,0.18)',
    borderRightColor: 'rgba(46,42,42,0.18)',
    borderBottomColor: 'rgba(46,42,42,0.06)',
  },
  panelContent: {
    flex: 1, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 12,
  },
  panelTitleRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4,
  },
  panelAccentLine: {
    width: 3, height: 24, borderRadius: 2,
  },
  panelTitle: {
    fontSize: 24, fontFamily: Font.displayBold, color: '#2E2A2A', letterSpacing: -0.3,
  },
  panelSubtitle: {
    fontSize: 14, fontFamily: Font.regular, color: 'rgba(46,42,42,0.45)', marginBottom: 18, marginLeft: 13,
  },
  panelHandle: {
    alignItems: 'center', paddingTop: 8,
  },
  panelHandleBar: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: 'rgba(46,42,42,0.12)',
  },

  // ── Quick Create Grid (2×3) ──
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
    backgroundColor: 'rgba(46,42,42,0.06)',
  },
  qcCardRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    borderWidth: 1,
    borderTopColor: 'rgba(46,42,42,0.25)',
    borderLeftColor: 'rgba(46,42,42,0.12)',
    borderRightColor: 'rgba(46,42,42,0.12)',
    borderBottomColor: 'rgba(46,42,42,0.04)',
  },
  qcIconWrap: {
    width: 48, height: 48, borderRadius: 24,
    borderWidth: 1, borderColor: 'rgba(46,42,42,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  qcLabel: {
    fontSize: 12, fontFamily: Font.bold, color: '#2E2A2A', letterSpacing: 0.3,
    textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
});

import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
  ActivityIndicator,
  Animated as RNAnimated,
} from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { MotiView } from 'moti';
import ReAnimated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import {
  Flame, X, Navigation, MapPin, Users, Clock,
  ChevronRight, MessageCircle, Zap, Telescope,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius, Spacing } from '../constants/theme';
import { MOCK_STORIES, MOCK_USERS } from '../constants/mockData';
import { CategoryIcon } from '../components/icons/CategoryIcons';
import BrandAvatar from '../components/ui/BrandAvatar';
import { FlameDisplay } from '../components/ui/FlameRating';
import CategoryBadge from '../components/ui/CategoryBadge';
import BrandButton from '../components/ui/BrandButton';
import { useLocation, useDiscoverFeed } from '../hooks/useSupabase';
import { FeedStory } from '../services/feed';
import { getDecayFromTimestamp, getDecayFromString } from '../utils/decay';

const { width: SW, height: SH } = Dimensions.get('window');

const DARK_BG = '#2A1520';
const GLASS_SURFACE = 'rgba(42, 21, 32, 0.72)';
const GLASS_BORDER = 'rgba(255, 255, 255, 0.10)';
const GLASS_BORDER_STRONG = 'rgba(255, 255, 255, 0.16)';
const TEXT_ON_DARK = '#FAF0ED';
const TEXT_ON_DARK_SECONDARY = 'rgba(250, 240, 237, 0.60)';
const TEXT_ON_DARK_TERTIARY = 'rgba(250, 240, 237, 0.35)';

const CAT_COLORS: Record<string, string> = {
  hangout: Brand.hangout, ride: Brand.ride, tickets: Brand.tickets,
  event: Brand.event, service: Brand.service, activity: Brand.activity,
};
const CAT_LABELS: Record<string, string> = {
  hangout: 'Hanging out', ride: 'Sharing a ride', tickets: 'Has tickets',
  event: 'At an event', service: 'Offering service', activity: 'Doing activity',
};

// Fallback mock markers when no Supabase data
const MOCK_MARKERS = MOCK_STORIES.map(story => {
  const user = MOCK_USERS.find(u => u.id === story.userId) || MOCK_USERS[0];
  return {
    id: story.id,
    user_id: story.userId,
    user_name: story.userName,
    user_avatar: null as string | null,
    user_score: user.score || 0,
    category: story.category,
    title: story.title,
    description: story.description,
    seats: story.seats,
    price: story.price,
    is_free: story.price === 0,
    latitude: story.latitude,
    longitude: story.longitude,
    expires_at: new Date(Date.now() + 3600000 * 4).toISOString(),
    created_at: new Date(Date.now() - 3600000).toISOString(),
    distance_m: parseFloat(story.distance) * 1000 || 2000,
    expiresIn: story.expiresIn,
    media_url: null as string | null,
    media_type: 'text',
  };
});

// Warm light map style — "Pale Dawn" inspired, friendly café feel
const MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#F7EFEA' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B5E5E' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#EDE4DE' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FFF0E8' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#E8D8D0' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#FFF5F0' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D4E8F0' }] },
  { featureType: 'water', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DDE8D8' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#F0E8E4' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#F2EBE6' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#F5EDE8' }] },
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'labels.text.fill', stylers: [{ color: '#A89C9C' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8B7D7D' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];

// ─── Location button with pulse animation ──────────────────────────────────
function LocationButton({ onPress }: { onPress: () => void }) {
  const pulseAnim = useRef(new RNAnimated.Value(0)).current;

  const handlePress = () => {
    pulseAnim.setValue(0);
    RNAnimated.sequence([
      RNAnimated.timing(pulseAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      RNAnimated.timing(pulseAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  const scale = pulseAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.88, 1] });

  return (
    <RNAnimated.View style={[s.locationBtn, { transform: [{ scale }] }]}>
      <TouchableOpacity style={s.locationBtnInner} onPress={handlePress} activeOpacity={0.8}>
        {/* Glass layers */}
        <View style={[StyleSheet.absoluteFill, s.locationBtnGlass]} />
        <LinearGradient
          colors={['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.04)']}
          style={StyleSheet.absoluteFill}
        />
        {/* Rim */}
        <View style={s.locationBtnRim} pointerEvents="none" />
        <Navigation size={18} color={TEXT_ON_DARK} strokeWidth={2.5} />
      </TouchableOpacity>
    </RNAnimated.View>
  );
}

export default function NearbyMapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const cardY = useSharedValue(340);

  // Real location
  const { location, loading: locLoading } = useLocation();
  const userLat = location?.lat || 36.8065;
  const userLng = location?.lng || 10.1815;

  // Real stories from Supabase (fallback to mock)
  const { stories: supaStories, loading: storiesLoading } = useDiscoverFeed(
    location?.lat || null,
    location?.lng || null,
    'all',
    '',
    10000,
  );

  // Merge: prefer Supabase, fallback to mock
  const allMarkers = useMemo(() => {
    if (supaStories.length > 0) return supaStories;
    return MOCK_MARKERS as any[];
  }, [supaStories]);

  // Filter by category
  const markers = useMemo(() => {
    if (selectedCategory === 'all') return allMarkers;
    return allMarkers.filter((m: any) => m.category === selectedCategory);
  }, [allMarkers, selectedCategory]);

  const selected = useMemo(() =>
    markers.find((m: any) => m.id === selectedId) || null,
  [markers, selectedId]);

  // Animate card slide-up
  useEffect(() => {
    if (selected) {
      cardY.value = withSpring(0, { damping: 22, stiffness: 160, mass: 0.8 });
    } else {
      cardY.value = withTiming(340, { duration: 250 });
    }
  }, [selected]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: cardY.value }],
    opacity: interpolate(cardY.value, [0, 340], [1, 0], Extrapolation.CLAMP),
  }));

  const handleMarkerPress = (marker: any) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedId(marker.id);
    mapRef.current?.animateToRegion(
      {
        latitude: marker.latitude - 0.012,
        longitude: marker.longitude,
        latitudeDelta: 0.035,
        longitudeDelta: 0.035,
      },
      600,
    );
  };

  const goToMyLocation = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    mapRef.current?.animateToRegion(
      { latitude: userLat, longitude: userLng, latitudeDelta: 0.06, longitudeDelta: 0.06 },
      500,
    );
  };

  const formatDistance = (m: number) => {
    if (m < 1000) return `${Math.round(m)}m`;
    return `${(m / 1000).toFixed(1)}km`;
  };

  const CATEGORIES_LIST = [
    { key: 'all', label: 'All', color: Brand.primary },
    { key: 'hangout', label: 'Hangouts', color: Brand.hangout },
    { key: 'ride', label: 'Rides', color: Brand.ride },
    { key: 'event', label: 'Events', color: Brand.event },
    { key: 'tickets', label: 'Tickets', color: Brand.tickets },
    { key: 'activity', label: 'Activities', color: Brand.activity },
    { key: 'service', label: 'Services', color: Brand.service },
  ];

  return (
    <View style={s.container}>

      {/* ── Map ── */}
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{
          latitude: userLat,
          longitude: userLng,
          latitudeDelta: 0.06,
          longitudeDelta: 0.06,
        }}
        customMapStyle={MAP_STYLE}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass={false}
        onPress={() => setSelectedId(null)}
      >
        {/* Radius circles */}
        <Circle
          center={{ latitude: userLat, longitude: userLng }}
          radius={5000}
          fillColor="rgba(140,47,70,0.04)"
          strokeColor="rgba(228,87,78,0.20)"
          strokeWidth={1.5}
        />
        <Circle
          center={{ latitude: userLat, longitude: userLng }}
          radius={1500}
          fillColor="rgba(140,47,70,0.08)"
          strokeColor="rgba(228,87,78,0.30)"
          strokeWidth={1}
        />

        {/* ── Living markers ── */}
        {markers.map((marker: any) => {
          const color = CAT_COLORS[marker.category] || Brand.primary;
          const decay = marker.expires_at
            ? getDecayFromTimestamp(marker.expires_at, marker.created_at)
            : getDecayFromString(marker.expiresIn || '24h left');
          const karma = marker.user_score || 0;
          // Karma-sized: base 28, up to 42 for blazing users
          const markerSize = 28 + Math.min(14, karma * 2.8);
          const isSelected = selectedId === marker.id;

          return (
            <Marker
              key={marker.id}
              coordinate={{ latitude: marker.latitude, longitude: marker.longitude }}
              onPress={() => handleMarkerPress(marker)}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <MotiView
                from={{ scale: 0.5, opacity: 0 }}
                animate={{
                  scale: isSelected ? 1.25 : 1,
                  opacity: decay.dying ? 0.4 : decay.urgent ? 0.7 : 1,
                }}
                transition={{ type: 'spring', damping: 15, stiffness: 150 }}
              >
                {/* Outer karma-based pulse ring */}
                <MotiView
                  from={{ scale: 1, opacity: 0.5 }}
                  animate={{ scale: 1.9, opacity: 0 }}
                  transition={{
                    type: 'timing',
                    duration: decay.urgent ? 1000 : 2400,
                    loop: true,
                  }}
                  style={[s.markerPulseOuter, {
                    width: markerSize + 20,
                    height: markerSize + 20,
                    borderRadius: (markerSize + 20) / 2,
                    borderColor: color,
                    top: -10,
                    left: -10,
                  }]}
                />
                {/* Inner pulse ring */}
                <MotiView
                  from={{ scale: 1, opacity: 0.6 }}
                  animate={{ scale: 1.45, opacity: 0 }}
                  transition={{
                    type: 'timing',
                    duration: decay.urgent ? 1000 : 2400,
                    loop: true,
                    delay: 300,
                  }}
                  style={[s.markerPulseInner, {
                    width: markerSize + 10,
                    height: markerSize + 10,
                    borderRadius: (markerSize + 10) / 2,
                    backgroundColor: color,
                    top: -5,
                    left: -5,
                  }]}
                />
                {/* Glow halo when selected */}
                {isSelected && (
                  <MotiView
                    from={{ opacity: 0.3 }}
                    animate={{ opacity: 0.8 }}
                    transition={{ type: 'timing', duration: 600, loop: true }}
                    style={[s.markerGlow, {
                      width: markerSize + 24,
                      height: markerSize + 24,
                      borderRadius: (markerSize + 24) / 2,
                      backgroundColor: color,
                      top: -12,
                      left: -12,
                    }]}
                  />
                )}
                {/* Core dot */}
                <View style={[s.markerCore, {
                  width: markerSize,
                  height: markerSize,
                  borderRadius: markerSize / 2,
                  borderColor: isSelected ? color : color + 'AA',
                  backgroundColor: DARK_BG,
                  shadowColor: color,
                  shadowOpacity: isSelected ? 0.8 : 0.15 + karma * 0.04,
                  shadowRadius: isSelected ? 14 : 6 + karma * 2,
                  borderWidth: isSelected ? 2.5 : 2,
                }]}>
                  <CategoryIcon category={marker.category} size={markerSize * 0.42} color={color} />
                </View>
              </MotiView>
            </Marker>
          );
        })}
      </MapView>

      {/* ── Loading indicator ── */}
      {(locLoading || storiesLoading) && (
        <View style={s.loadingWrap}>
          <View style={s.loadingPill}>
            <ActivityIndicator color={Brand.primaryLight} size="small" />
            <Text style={s.loadingText}>Scanning nearby…</Text>
          </View>
        </View>
      )}

      {/* ── Top gradient fade ── */}
      <LinearGradient
        colors={['rgba(42,21,32,0.82)', 'rgba(42,21,32,0.40)', 'transparent']}
        style={s.topGradient}
        pointerEvents="none"
      />

      {/* ── Header ── */}
      <MotiView
        from={{ opacity: 0, translateY: -24 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 120, delay: 150 }}
        style={s.headerWrap}
      >
        {/* Back button */}
        <TouchableOpacity style={s.headerBtn} onPress={() => router.back()} activeOpacity={0.8}>
          <View style={s.glassCircle}>
            <LinearGradient
              colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={s.glassCircleRim} pointerEvents="none" />
            <X size={18} color={TEXT_ON_DARK} strokeWidth={2.5} />
          </View>
        </TouchableOpacity>

        {/* Center title block */}
        <View style={s.headerCenter}>
          <MotiView
            from={{ rotate: '-8deg', scale: 0.9 }}
            animate={{ rotate: '8deg', scale: 1.1 }}
            transition={{ type: 'timing', duration: 1800, loop: true }}
          >
            <Flame size={20} color={Brand.hangout} fill={Brand.hangout} strokeWidth={0} />
          </MotiView>
          <Text style={s.headerTitle}>Explore Nearby</Text>
          <MotiView
            from={{ opacity: 0.35 }}
            animate={{ opacity: 1 }}
            transition={{ type: 'timing', duration: 900, loop: true }}
          >
            <View style={s.liveBadge}>
              <View style={s.liveDot} />
              <Text style={s.liveText}>LIVE</Text>
            </View>
          </MotiView>
        </View>

        {/* Stats pills */}
        <View style={s.headerStatsCol}>
          <MotiView
            from={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 14, stiffness: 160, delay: 400 }}
          >
            <View style={s.glassChip}>
              <Zap size={11} color={Brand.accent} fill={Brand.accent} strokeWidth={0} />
              <Text style={s.glassChipText}>{markers.length} active</Text>
            </View>
          </MotiView>
          <MotiView
            from={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', damping: 14, stiffness: 160, delay: 550 }}
          >
            <View style={s.glassChip}>
              <MapPin size={11} color={Brand.pink} strokeWidth={2.5} />
              <Text style={s.glassChipText}>5 km radius</Text>
            </View>
          </MotiView>
        </View>
      </MotiView>

      {/* ── Location re-center button ── */}
      <View style={s.locationBtnWrap}>
        <LocationButton onPress={goToMyLocation} />
      </View>

      {/* ── Category filter chips (hidden when card is shown) ── */}
      {!selected && (
        <View style={s.filterRow} pointerEvents="box-none">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.filterScroll}
          >
            {CATEGORIES_LIST.map((cat, index) => {
              const isActive = selectedCategory === cat.key;
              return (
                <MotiView
                  key={cat.key}
                  from={{ opacity: 0, translateY: 16 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={{ type: 'spring', damping: 18, stiffness: 140, delay: 300 + index * 55 }}
                >
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setSelectedCategory(cat.key);
                      setSelectedId(null);
                    }}
                  >
                    <MotiView
                      animate={{ scale: isActive ? 1.04 : 1 }}
                      transition={{ type: 'spring', damping: 12, stiffness: 180 }}
                    >
                      {isActive ? (
                        /* Active: gradient fill */
                        <LinearGradient
                          colors={[cat.color + 'EE', cat.color + 'BB']}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[s.filterChip, s.filterChipActive]}
                        >
                          {/* Inner shine */}
                          <LinearGradient
                            colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.0)']}
                            style={StyleSheet.absoluteFill}
                            pointerEvents="none"
                          />
                          {/* Glow rim */}
                          <View style={[s.filterChipRim, { borderColor: cat.color + '60' }]} pointerEvents="none" />
                          {cat.key !== 'all' && <CategoryIcon category={cat.key} size={13} color="#FFF" />}
                          <Text style={[s.filterChipText, s.filterChipTextActive]}>{cat.label}</Text>
                        </LinearGradient>
                      ) : (
                        /* Inactive: glass */
                        <View style={[s.filterChip, s.filterChipInactive, { borderColor: cat.color + '35' }]}>
                          <LinearGradient
                            colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)']}
                            style={StyleSheet.absoluteFill}
                          />
                          <View style={s.filterChipRim} pointerEvents="none" />
                          {cat.key !== 'all' && <CategoryIcon category={cat.key} size={13} color={cat.color} />}
                          <Text style={[s.filterChipText, { color: cat.color }]}>{cat.label}</Text>
                        </View>
                      )}
                    </MotiView>
                  </TouchableOpacity>
                </MotiView>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* ── Selected story card (glass, slides up) ── */}
      {selected && (
        <ReAnimated.View style={[s.cardWrap, cardStyle]}>
          {/* Glass base layers */}
          <View style={s.cardGlassBase} />
          <LinearGradient
            colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.06)']}
            style={[StyleSheet.absoluteFill, { borderRadius: BorderRadius.card }]}
            pointerEvents="none"
          />
          {/* Top frost highlight */}
          <LinearGradient
            colors={['rgba(255,255,255,0.18)', 'transparent']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 0.4 }}
            style={[StyleSheet.absoluteFill, { borderRadius: BorderRadius.card, height: '40%' }]}
            pointerEvents="none"
          />
          {/* Category accent line at top */}
          <LinearGradient
            colors={[CAT_COLORS[selected.category] || Brand.primary, 'transparent']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={s.cardAccentLine}
            pointerEvents="none"
          />
          {/* Glass rim */}
          <View style={s.cardRim} pointerEvents="none" />

          {/* Tap whole card to navigate to detail */}
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => router.push(`/card-detail?storyId=${selected.id}`)}
          >
            <View style={s.cardInner}>

              {/* ── User row ── */}
              <View style={s.cardUserRow}>
                <BrandAvatar
                  name={selected.user_name || selected.userName || 'User'}
                  size={52}
                  imageUrl={selected.user_avatar}
                  karmaScore={selected.user_score}
                />
                <View style={s.cardUserInfo}>
                  <View style={s.cardNameRow}>
                    <Text style={s.cardUserName}>{selected.user_name || selected.userName}</Text>
                    <FlameDisplay rating={selected.user_score || 0} size="sm" />
                  </View>
                  <Text style={s.cardUserMeta}>
                    {formatDistance(selected.distance_m || 0)} away
                  </Text>
                </View>
                {/* Category badge top-right */}
                <CategoryBadge categoryId={selected.category} variant="subtle" size="sm" showLabel={false} />
              </View>

              {/* ── Activity row ── */}
              <View style={s.cardActivity}>
                <View style={[s.cardActivityIcon, {
                  backgroundColor: (CAT_COLORS[selected.category] || Brand.primary) + '22',
                  borderColor: (CAT_COLORS[selected.category] || Brand.primary) + '30',
                }]}>
                  <CategoryIcon
                    category={selected.category}
                    size={20}
                    color={CAT_COLORS[selected.category] || Brand.primary}
                  />
                </View>
                <View style={s.cardActivityContent}>
                  <Text style={[s.cardActivityLabel, { color: (CAT_COLORS[selected.category] || Brand.primary) + 'CC' }]}>
                    {CAT_LABELS[selected.category] || 'Active'}
                  </Text>
                  <Text style={s.cardActivityTitle} numberOfLines={1}>
                    {selected.title}
                  </Text>
                </View>
                <ChevronRight size={17} color={TEXT_ON_DARK_TERTIARY} strokeWidth={2.5} />
              </View>

              {/* ── Info chips ── */}
              <View style={s.cardChipsRow}>
                <View style={[s.chip, { backgroundColor: Brand.accent + '20', borderColor: Brand.accent + '30' }]}>
                  <Clock size={11} color={Brand.accentLight} strokeWidth={2.5} />
                  <Text style={[s.chipText, { color: Brand.accentLight }]}>
                    {selected.expiresIn || 'Active'}
                  </Text>
                </View>
                <View style={[s.chip, { backgroundColor: Brand.success + '20', borderColor: Brand.success + '30' }]}>
                  <Text style={[s.chipText, { color: Brand.success }]}>
                    {selected.is_free || selected.price === 0 ? 'FREE' : `${selected.price} TND`}
                  </Text>
                </View>
                <View style={[s.chip, { backgroundColor: Brand.pink + '20', borderColor: Brand.pink + '30' }]}>
                  <Users size={11} color={Brand.pink} strokeWidth={2.5} />
                  <Text style={[s.chipText, { color: Brand.pink }]}>{selected.seats}</Text>
                </View>
              </View>

              {/* ── Action buttons ── */}
              <View style={s.cardActions}>
                <TouchableOpacity
                  style={s.actionBtnGlass}
                  activeOpacity={0.8}
                  onPress={() => {
                    Haptics.selectionAsync();
                    router.push(`/user-profile?userId=${selected.user_id || selected.userId}`);
                  }}
                >
                  <LinearGradient
                    colors={['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.04)']}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={s.actionBtnRim} pointerEvents="none" />
                  <Users size={15} color={TEXT_ON_DARK_SECONDARY} strokeWidth={2.5} />
                  <Text style={s.actionBtnGlassText}>Profile</Text>
                </TouchableOpacity>

                <View style={s.actionBtnPrimaryWrap}>
                  <BrandButton
                    title="Request"
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      router.push(`/card-detail?storyId=${selected.id}`);
                    }}
                    variant="primary"
                    size="sm"
                    icon={<MessageCircle size={15} color="#FFF" strokeWidth={2.5} />}
                    fullWidth
                  />
                </View>
              </View>

            </View>
          </TouchableOpacity>
        </ReAnimated.View>
      )}

      {/* ── Empty state ── */}
      {!storiesLoading && markers.length === 0 && !selected && (
        <View style={s.emptyStateWrap} pointerEvents="box-none">
          <MotiView
            from={{ scale: 0.82, opacity: 0, translateY: 20 }}
            animate={{ scale: 1, opacity: 1, translateY: 0 }}
            transition={{ type: 'spring', damping: 16, stiffness: 120, delay: 200 }}
          >
            <View style={s.emptyCard}>
              {/* Glass layers */}
              <LinearGradient
                colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.04)']}
                style={[StyleSheet.absoluteFill, { borderRadius: 28 }]}
                pointerEvents="none"
              />
              <View style={s.emptyCardRim} pointerEvents="none" />

              <MotiView
                from={{ rotate: '-5deg' }}
                animate={{ rotate: '5deg' }}
                transition={{ type: 'timing', duration: 2000, loop: true }}
              >
                <Telescope size={48} color={Brand.primaryLight} strokeWidth={1.5} />
              </MotiView>
              <Text style={s.emptyTitle}>No one nearby yet</Text>
              <Text style={s.emptySubtitle}>Be the first to post a story in this area!</Text>
              <View style={{ marginTop: 6 }}>
                <BrandButton
                  title="Post a Story"
                  onPress={() => router.push('/(tabs)/create')}
                  variant="primary"
                  size="sm"
                />
              </View>
            </View>
          </MotiView>
        </View>
      )}

      {/* ── Scanning line with gradient glow ── */}
      <MotiView
        from={{ translateY: -10 }}
        animate={{ translateY: SH }}
        transition={{ type: 'timing', duration: 4000, loop: true, delay: 1000 }}
        style={s.scanLineWrap}
        pointerEvents="none"
      >
        <LinearGradient
          colors={['transparent', Brand.primaryLight + '30', Brand.primaryLight + '50', Brand.primaryLight + '30', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={s.scanLine}
        />
        {/* Subtle vertical glow below the line */}
        <LinearGradient
          colors={[Brand.primaryLight + '14', 'transparent']}
          style={s.scanGlow}
          pointerEvents="none"
        />
      </MotiView>

      {/* ── Bottom gradient ── */}
      <LinearGradient
        colors={['transparent', 'rgba(42,21,32,0.55)', 'rgba(42,21,32,0.85)']}
        style={s.bottomGrad}
        pointerEvents="none"
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: DARK_BG },

  // Loading
  loadingWrap: {
    position: 'absolute', top: '50%', alignSelf: 'center', zIndex: 30,
  },
  loadingPill: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: GLASS_SURFACE,
    paddingHorizontal: 18, paddingVertical: 11,
    borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: GLASS_BORDER_STRONG,
  },
  loadingText: {
    fontSize: 13, fontFamily: Font.semibold, color: TEXT_ON_DARK_SECONDARY,
  },

  // ── Marker styles ──
  markerPulseOuter: {
    position: 'absolute',
    borderWidth: 1.5,
  },
  markerPulseInner: {
    position: 'absolute',
    opacity: 0.25,
  },
  markerGlow: {
    position: 'absolute',
    opacity: 0.18,
  },
  markerCore: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    elevation: 6,
  },

  // ── Header ──
  topGradient: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: Platform.OS === 'ios' ? 160 : 140,
    zIndex: 9,
  },
  headerWrap: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingHorizontal: Spacing.screen,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  headerBtn: {},
  glassCircle: {
    width: 44, height: 44, borderRadius: 22,
    overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: GLASS_SURFACE,
  },
  glassCircleRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 22,
    borderWidth: 1,
    borderTopColor: GLASS_BORDER_STRONG,
    borderLeftColor: GLASS_BORDER,
    borderRightColor: GLASS_BORDER,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  headerCenter: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
  },
  headerTitle: {
    fontSize: 21, fontFamily: Font.displayBold, color: TEXT_ON_DARK, letterSpacing: -0.5,
  },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(74,222,128,0.14)',
    paddingHorizontal: 9, paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: 'rgba(74,222,128,0.20)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Brand.success },
  liveText: { fontSize: 10, fontFamily: Font.bold, color: Brand.success, letterSpacing: 1.2 },
  headerStatsCol: { gap: 5, alignItems: 'flex-end' },
  glassChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: GLASS_SURFACE,
    paddingHorizontal: 11, paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: GLASS_BORDER_STRONG,
  },
  glassChipText: { fontSize: 11, fontFamily: Font.semibold, color: TEXT_ON_DARK_SECONDARY },

  // ── Location button ──
  locationBtnWrap: {
    position: 'absolute',
    right: Spacing.screen,
    bottom: Platform.OS === 'ios' ? 200 : 180,
    zIndex: 15,
  },
  locationBtn: {},
  locationBtnInner: {
    width: 48, height: 48, borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: GLASS_SURFACE,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  locationBtnGlass: {
    borderRadius: 24,
    backgroundColor: GLASS_SURFACE,
  },
  locationBtnRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 1,
    borderTopColor: GLASS_BORDER_STRONG,
    borderLeftColor: GLASS_BORDER,
    borderRightColor: GLASS_BORDER,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },

  // ── Filter chips ──
  filterRow: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 104 : 92,
    left: 0, right: 0, zIndex: 15,
  },
  filterScroll: { paddingHorizontal: Spacing.screen, gap: 8, paddingBottom: 4 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 13, paddingVertical: 9,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    borderWidth: 1,
  },
  filterChipActive: {
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  filterChipInactive: {
    backgroundColor: GLASS_SURFACE,
  },
  filterChipRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderTopColor: GLASS_BORDER_STRONG,
    borderLeftColor: GLASS_BORDER,
    borderRightColor: GLASS_BORDER,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  filterChipText: { fontSize: 12, fontFamily: Font.bold },
  filterChipTextActive: { color: '#FFFFFF' },

  // ── Detail card ──
  cardWrap: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 48 : 28,
    left: Spacing.screen, right: Spacing.screen,
    zIndex: 20,
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.55,
    shadowRadius: 40,
    elevation: 24,
  },
  cardGlassBase: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: GLASS_SURFACE,
    borderRadius: BorderRadius.card,
  },
  cardAccentLine: {
    position: 'absolute', top: 0, left: 0, right: 0, height: 2.5,
    borderTopLeftRadius: BorderRadius.card,
    borderTopRightRadius: BorderRadius.card,
    zIndex: 2,
  },
  cardRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: BorderRadius.card,
    borderWidth: 1,
    borderTopColor: GLASS_BORDER_STRONG,
    borderLeftColor: GLASS_BORDER,
    borderRightColor: GLASS_BORDER,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  cardInner: { padding: 20, gap: 16 },

  // User row
  cardUserRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  cardUserInfo: { flex: 1, gap: 3 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardUserName: { fontSize: 17, fontFamily: Font.displayBold, color: TEXT_ON_DARK, letterSpacing: -0.3 },
  cardUserMeta: { fontSize: 12, fontFamily: Font.semibold, color: TEXT_ON_DARK_TERTIARY },

  // Activity row
  cardActivity: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(255,255,255,0.07)',
    padding: 13, borderRadius: 18,
    borderWidth: 1, borderColor: GLASS_BORDER,
  },
  cardActivityIcon: {
    width: 42, height: 42, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  cardActivityContent: { flex: 1, gap: 2 },
  cardActivityLabel: {
    fontSize: 10, fontFamily: Font.bold,
    letterSpacing: 0.9, textTransform: 'uppercase',
  },
  cardActivityTitle: { fontSize: 15, fontFamily: Font.bold, color: TEXT_ON_DARK, letterSpacing: -0.2 },

  // Chips
  cardChipsRow: { flexDirection: 'row', gap: 7, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  chipText: { fontSize: 11, fontFamily: Font.bold },

  // Action buttons
  cardActions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  actionBtnGlass: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    height: 42, paddingHorizontal: 16,
    borderRadius: 14, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1, borderColor: GLASS_BORDER_STRONG,
  },
  actionBtnRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 14,
    borderWidth: 1,
    borderTopColor: GLASS_BORDER_STRONG,
    borderLeftColor: GLASS_BORDER,
    borderRightColor: GLASS_BORDER,
    borderBottomColor: 'transparent',
  },
  actionBtnGlassText: { fontSize: 13, fontFamily: Font.bold, color: TEXT_ON_DARK_SECONDARY },
  actionBtnPrimaryWrap: { flex: 1 },

  // ── Empty state ──
  emptyStateWrap: {
    position: 'absolute', top: '32%', left: 0, right: 0, alignItems: 'center', zIndex: 15,
    paddingHorizontal: Spacing.screen,
  },
  emptyCard: {
    backgroundColor: GLASS_SURFACE,
    borderRadius: 28,
    padding: 32,
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.4,
    shadowRadius: 32,
    elevation: 16,
  },
  emptyCardRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 28,
    borderWidth: 1,
    borderTopColor: GLASS_BORDER_STRONG,
    borderLeftColor: GLASS_BORDER,
    borderRightColor: GLASS_BORDER,
    borderBottomColor: 'rgba(255,255,255,0.03)',
  },
  emptyTitle: {
    fontSize: 20, fontFamily: Font.displayBold, color: TEXT_ON_DARK,
    textAlign: 'center', letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: 14, fontFamily: Font.regular, color: TEXT_ON_DARK_SECONDARY,
    textAlign: 'center', lineHeight: 20, paddingHorizontal: 12,
  },

  // ── Scanning line ──
  scanLineWrap: {
    position: 'absolute', left: 0, right: 0,
    height: 32, zIndex: 2,
  },
  scanLine: {
    height: 2,
    width: '100%',
  },
  scanGlow: {
    height: 30,
    width: '100%',
    marginTop: 0,
  },

  // ── Bottom gradient ──
  bottomGrad: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 140,
    pointerEvents: 'none',
  } as any,
});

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
  ChevronRight, MessageCircle, Zap,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Brand, Font, BorderRadius, Spacing, Shadows } from '../constants/theme';
import { MOCK_STORIES, MOCK_USERS } from '../constants/mockData';
import { CategoryIcon } from '../components/icons/CategoryIcons';
import BrandAvatar from '../components/ui/BrandAvatar';
import { FlameDisplay } from '../components/ui/FlameRating';
import { useLocation, useDiscoverFeed } from '../hooks/useSupabase';
import { FeedStory } from '../services/feed';
import { getDecayFromTimestamp, getDecayFromString } from '../utils/decay';

const { width: SW, height: SH } = Dimensions.get('window');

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
    expires_at: new Date(Date.now() + 3600000 * 4).toISOString(), // 4h from now
    created_at: new Date(Date.now() - 3600000).toISOString(),
    distance_m: parseFloat(story.distance) * 1000 || 2000,
    expiresIn: story.expiresIn,
    media_url: null as string | null,
    media_type: 'text',
  };
});

// Warm light map style — "Pale Dawn" inspired, friendly café feel
const MAP_STYLE = [
  // Base — warm off-white land
  { elementType: 'geometry', stylers: [{ color: '#F7EFEA' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#6B5E5E' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#FFFFFF' }] },
  // Roads — soft warm beige
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#FFFFFF' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#EDE4DE' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#FFF0E8' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#E8D8D0' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#FFF5F0' }] },
  // Water — soft warm blue
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#D4E8F0' }] },
  { featureType: 'water', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  // Parks — soft sage green
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#DDE8D8' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#F0E8E4' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#F2EBE6' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#F5EDE8' }] },
  // Hide clutter
  { featureType: 'transit', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative', elementType: 'labels.text.fill', stylers: [{ color: '#A89C9C' }] },
  // Road labels — subtle warm grey
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8B7D7D' }] },
  { featureType: 'road', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
];

export default function NearbyMapScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const cardY = useSharedValue(300);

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

  // Animate card
  useEffect(() => {
    if (selected) {
      cardY.value = withSpring(0, { damping: 22, stiffness: 160, mass: 0.8 });
    } else {
      cardY.value = withTiming(300, { duration: 250 });
    }
  }, [selected]);

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: cardY.value }],
    opacity: interpolate(cardY.value, [0, 300], [1, 0], Extrapolation.CLAMP),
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
        {/* Your radius circles */}
        <Circle
          center={{ latitude: userLat, longitude: userLng }}
          radius={5000}
          fillColor="rgba(140,47,70,0.04)"
          strokeColor="rgba(168,65,90,0.15)"
          strokeWidth={1.5}
        />
        <Circle
          center={{ latitude: userLat, longitude: userLng }}
          radius={1500}
          fillColor="rgba(140,47,70,0.08)"
          strokeColor="rgba(168,65,90,0.22)"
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
                  scale: isSelected ? 1.2 : 1,
                  opacity: decay.dying ? 0.4 : decay.urgent ? 0.7 : 1,
                }}
                transition={{ type: 'spring', damping: 15, stiffness: 150 }}
              >
                {/* Pulse ring — faster when urgent */}
                <MotiView
                  from={{ scale: 1, opacity: 0.4 }}
                  animate={{ scale: 1.8, opacity: 0 }}
                  transition={{
                    type: 'timing',
                    duration: decay.urgent ? 1200 : 2500,
                    loop: true,
                  }}
                  style={[s.markerPulse, {
                    width: markerSize + 16,
                    height: markerSize + 16,
                    borderRadius: (markerSize + 16) / 2,
                    borderColor: color,
                  }]}
                />
                {/* Core dot */}
                <View style={[s.markerCore, {
                  width: markerSize,
                  height: markerSize,
                  borderRadius: markerSize / 2,
                  borderColor: color,
                  backgroundColor: '#FFF8F4',
                  shadowColor: color,
                  shadowOpacity: 0.15 + karma * 0.04,
                  shadowRadius: 6 + karma * 2,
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
          <ActivityIndicator color={Brand.primaryLight} size="small" />
        </View>
      )}

      {/* ── Top header ── */}
      <MotiView
        from={{ opacity: 0, translateY: -30 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: 'spring', damping: 20, stiffness: 120, delay: 200 }}
      >
        <LinearGradient
          colors={['rgba(255,248,244,0.85)', 'rgba(255,248,244,0.4)', 'transparent']}
          style={s.topGradient}
          pointerEvents="box-none"
        >
          <View style={s.header}>
            <TouchableOpacity style={s.headerBtn} onPress={() => router.back()}>
              <X size={20} color="#2E2A2A" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={s.headerCenter}>
              <MotiView
                from={{ rotate: '-8deg', scale: 0.9 }}
                animate={{ rotate: '8deg', scale: 1.1 }}
                transition={{ type: 'timing', duration: 1800, loop: true }}
              >
                <Flame size={22} color={Brand.hangout} fill={Brand.hangout} strokeWidth={0} />
              </MotiView>
              <Text style={s.headerTitle}>Nearby</Text>
              <MotiView
                from={{ opacity: 0.3 }}
                animate={{ opacity: 1 }}
                transition={{ type: 'timing', duration: 1000, loop: true }}
              >
                <View style={s.liveBadge}>
                  <View style={s.liveDot} />
                  <Text style={s.liveText}>LIVE</Text>
                </View>
              </MotiView>
            </View>
            <TouchableOpacity style={s.headerBtn} onPress={goToMyLocation}>
              <Navigation size={18} color="#2E2A2A" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </MotiView>

      {/* ── Stats pills ── */}
      <View style={s.statsRow} pointerEvents="none">
        <MotiView
          from={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 15, stiffness: 150, delay: 500 }}
        >
          <View style={s.statPill}>
            <Zap size={13} color={Brand.hangout} fill={Brand.hangout} strokeWidth={0} />
            <Text style={s.statPillText}>{markers.length} active now</Text>
          </View>
        </MotiView>
        <MotiView
          from={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 15, stiffness: 150, delay: 650 }}
        >
          <View style={s.statPill}>
            <MapPin size={13} color={Brand.pink} strokeWidth={2.5} />
            <Text style={s.statPillText}>within 5 km</Text>
          </View>
        </MotiView>
      </View>

      {/* ── Selected story card ── */}
      {selected && (
        <ReAnimated.View style={[s.cardWrap, cardStyle]}>
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={() => router.push(`/card-detail?storyId=${selected.id}`)}
          >
            <View style={s.card}>
              <LinearGradient
                colors={[CAT_COLORS[selected.category] || Brand.primary, 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.cardGlow}
                pointerEvents="none"
              />

              {/* User row */}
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
              </View>

              {/* Activity */}
              <View style={s.cardActivity}>
                <View style={[s.cardActivityIcon, { backgroundColor: (CAT_COLORS[selected.category] || Brand.primary) + '20' }]}>
                  <CategoryIcon category={selected.category} size={20} color={CAT_COLORS[selected.category] || Brand.primary} />
                </View>
                <View style={s.cardActivityContent}>
                  <Text style={s.cardActivityLabel}>
                    {CAT_LABELS[selected.category] || 'Active'}
                  </Text>
                  <Text style={s.cardActivityTitle} numberOfLines={1}>
                    {selected.title}
                  </Text>
                </View>
                <ChevronRight size={18} color="rgba(46,42,42,0.3)" strokeWidth={2.5} />
              </View>

              {/* Bottom chips + actions */}
              <View style={s.cardBottomRow}>
                <View style={s.cardChips}>
                  <View style={[s.chip, { backgroundColor: Brand.accent + '18' }]}>
                    <Clock size={11} color={Brand.accentLight} strokeWidth={2.5} />
                    <Text style={[s.chipText, { color: Brand.accentLight }]}>
                      {selected.expiresIn || 'Active'}
                    </Text>
                  </View>
                  <View style={[s.chip, { backgroundColor: Brand.success + '18' }]}>
                    <Text style={[s.chipText, { color: Brand.success }]}>
                      {selected.is_free || selected.price === 0 ? 'FREE' : `${selected.price} TND`}
                    </Text>
                  </View>
                  <View style={[s.chip, { backgroundColor: Brand.pink + '18' }]}>
                    <Users size={11} color={Brand.pink} strokeWidth={2.5} />
                    <Text style={[s.chipText, { color: Brand.pink }]}>{selected.seats}</Text>
                  </View>
                </View>
                <View style={s.cardActions}>
                  <TouchableOpacity
                    style={s.actionBtn}
                    onPress={() => {
                      Haptics.selectionAsync();
                      router.push(`/user-profile?userId=${selected.user_id || selected.userId}`);
                    }}
                  >
                    <Users size={16} color="rgba(46,42,42,0.7)" strokeWidth={2.5} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.actionBtn, s.actionBtnPrimary]}
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      router.push(`/card-detail?storyId=${selected.id}`);
                    }}
                  >
                    <MessageCircle size={16} color="#FFF" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </ReAnimated.View>
      )}

      {/* ── Category filter chips ── */}
      {!selected && (
        <MotiView
          from={{ opacity: 0, translateY: 20 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 18, delay: 300 }}
          style={s.filterRow}
        >
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterScroll}>
            {[
              { key: 'all', label: 'All', color: Brand.primary },
              { key: 'hangout', label: 'Hangouts', color: Brand.hangout },
              { key: 'ride', label: 'Rides', color: Brand.ride },
              { key: 'event', label: 'Events', color: Brand.event },
              { key: 'tickets', label: 'Tickets', color: Brand.tickets },
              { key: 'activity', label: 'Activities', color: Brand.activity },
              { key: 'service', label: 'Services', color: Brand.service },
            ].map(cat => {
              const isActive = selectedCategory === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  style={[
                    s.filterChip,
                    { borderColor: cat.color + (isActive ? '80' : '30') },
                    isActive && { backgroundColor: cat.color + '25' },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setSelectedCategory(cat.key);
                    setSelectedId(null);
                  }}
                >
                  {cat.key !== 'all' && <CategoryIcon category={cat.key} size={14} color={cat.color} />}
                  <Text style={[s.filterChipText, { color: cat.color }]}>{cat.label}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </MotiView>
      )}

      {/* ── Empty state ── */}
      {!storiesLoading && markers.length === 0 && !selected && (
        <View style={s.emptyState}>
          <MotiView
            from={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', damping: 14 }}
          >
            <Text style={s.emptyEmoji}>🔭</Text>
            <Text style={s.emptyTitle}>No one nearby yet</Text>
            <Text style={s.emptySubtitle}>Be the first to post a story in this area!</Text>
            <TouchableOpacity
              style={s.emptyBtn}
              onPress={() => router.push('/(tabs)/create')}
              activeOpacity={0.85}
            >
              <Text style={s.emptyBtnText}>Post a Story</Text>
            </TouchableOpacity>
          </MotiView>
        </View>
      )}

      {/* ── Scanning line ── */}
      <MotiView
        from={{ translateY: -10 }}
        animate={{ translateY: SH }}
        transition={{ type: 'timing', duration: 4000, loop: true, delay: 1000 }}
        style={s.scanLine}
        pointerEvents="none"
      />

      {/* ── Bottom gradient ── */}
      <LinearGradient
        colors={['transparent', 'rgba(255,248,244,0.6)', 'rgba(255,248,244,0.9)']}
        style={s.bottomGrad}
        pointerEvents="none"
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8F4' },

  // Loading
  loadingWrap: {
    position: 'absolute', top: '50%', alignSelf: 'center', zIndex: 30,
  },

  // Marker
  markerPulse: {
    position: 'absolute',
    borderWidth: 1.5,
    top: -8,
    left: -8,
  },
  markerCore: {
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },

  // Header
  topGradient: {
    position: 'absolute', top: 0, left: 0, right: 0,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: 24, zIndex: 10,
  },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: Spacing.screen, gap: 12,
  },
  headerBtn: {
    width: 44, height: 44, borderRadius: 15,
    backgroundColor: 'rgba(46,42,42,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(46,42,42,0.06)',
  },
  headerCenter: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  headerTitle: {
    fontSize: 22, fontFamily: Font.displayBold, color: '#2E2A2A', letterSpacing: -0.5,
  },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: 'rgba(74,222,128,0.12)',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: 'rgba(74,222,128,0.15)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Brand.success },
  liveText: { fontSize: 10, fontFamily: Font.bold, color: Brand.success, letterSpacing: 1.2 },

  // Stats
  statsRow: {
    position: 'absolute', top: Platform.OS === 'ios' ? 114 : 98,
    left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 10, zIndex: 10,
  },
  statPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,252,250,0.88)',
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1, borderColor: 'rgba(46,42,42,0.08)',
  },
  statPillText: { fontSize: 12, fontFamily: Font.semibold, color: 'rgba(46,42,42,0.65)' },

  // Selected card
  cardWrap: {
    position: 'absolute', bottom: Platform.OS === 'ios' ? 44 : 24,
    left: Spacing.screen, right: Spacing.screen, zIndex: 20,
  },
  card: {
    backgroundColor: 'rgba(255,252,250,0.96)', borderRadius: 26, padding: 20,
    borderWidth: 1, borderColor: 'rgba(46,42,42,0.1)', overflow: 'hidden', gap: 16,
    ...Shadows.xl,
  },
  cardGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 2 },
  cardUserRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cardUserInfo: { flex: 1, gap: 3 },
  cardNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardUserName: { fontSize: 18, fontFamily: Font.displayBold, color: '#2E2A2A', letterSpacing: -0.3 },
  cardUserMeta: { fontSize: 12, fontFamily: Font.semibold, color: 'rgba(46,42,42,0.35)' },

  cardActivity: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(46,42,42,0.05)', padding: 14, borderRadius: 18,
    borderWidth: 1, borderColor: 'rgba(46,42,42,0.06)',
  },
  cardActivityIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  cardActivityContent: { flex: 1, gap: 2 },
  cardActivityLabel: {
    fontSize: 11, fontFamily: Font.bold, color: 'rgba(46,42,42,0.4)',
    letterSpacing: 0.8, textTransform: 'uppercase',
  },
  cardActivityTitle: { fontSize: 15, fontFamily: Font.bold, color: '#2E2A2A', letterSpacing: -0.2 },

  cardBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardChips: { flexDirection: 'row', gap: 6, flex: 1, flexWrap: 'wrap' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: BorderRadius.full },
  chipText: { fontSize: 11, fontFamily: Font.bold },
  cardActions: { flexDirection: 'row', gap: 8, marginLeft: 10 },
  actionBtn: {
    width: 38, height: 38, borderRadius: 13,
    backgroundColor: 'rgba(46,42,42,0.08)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(46,42,42,0.06)',
  },
  actionBtnPrimary: { backgroundColor: Brand.primary, borderColor: Brand.primaryLight + '40' },

  // Filters
  filterRow: {
    position: 'absolute', bottom: Platform.OS === 'ios' ? 100 : 88, left: 0, right: 0, zIndex: 15,
  },
  filterScroll: { paddingHorizontal: Spacing.screen, gap: 8 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: 'rgba(255,248,244,0.88)',
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: BorderRadius.full, borderWidth: 1,
  },
  filterChipText: { fontSize: 12, fontFamily: Font.bold },

  // Empty state
  emptyState: {
    position: 'absolute', top: '35%', left: 0, right: 0, alignItems: 'center', zIndex: 15,
  },
  emptyEmoji: { fontSize: 48, textAlign: 'center', marginBottom: 12 },
  emptyTitle: { fontSize: 20, fontFamily: Font.displayBold, color: '#2E2A2A', textAlign: 'center' },
  emptySubtitle: {
    fontSize: 14, fontFamily: Font.regular, color: 'rgba(46,42,42,0.5)',
    textAlign: 'center', marginTop: 6, marginBottom: 20, paddingHorizontal: 40,
  },
  emptyBtn: {
    backgroundColor: Brand.primary, paddingHorizontal: 24, paddingVertical: 12,
    borderRadius: BorderRadius.button,
  },
  emptyBtnText: { fontSize: 15, fontFamily: Font.bold, color: '#FFF' },

  // Scan line
  scanLine: {
    position: 'absolute', left: 0, right: 0, height: 2,
    backgroundColor: Brand.primaryLight + '15', zIndex: 2,
  },

  // Bottom gradient
  bottomGrad: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 120 },
});

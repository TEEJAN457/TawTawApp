import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  ScrollView,
  TouchableOpacity,
  TextInput,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Platform,
  KeyboardAvoidingView,
  Animated,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import LottieView from 'lottie-react-native';
import { Storage } from '../utils/storage';
import { Brand, Colors, Spacing, BorderRadius, Shadows, Font } from '../constants/theme';
import { Animations } from '../components/ui/LottieAnimations';
import { INTEREST_TOPICS } from '../constants/interests';
import BrandAvatar from '../components/ui/BrandAvatar';
import { AuthService } from '../services/auth';
import { ProfileService } from '../services/profiles';

const { width, height } = Dimensions.get('window');

// ============================================
// STEP 1 DATA — Intro swiper pages
// ============================================
const INTRO_PAGES = [
  {
    title: 'Discover What\'s\nAround You',
    description: 'See real-time activities, events, and opportunities near you',
    gradient: [Brand.primary, Brand.primaryLight] as const,
    bubbles: [
      { icon: 'beer-outline' as const, color: '#C8942A', size: 48, x: 0.22, y: 0.22 },
      { icon: 'car-outline' as const, color: Brand.primary, size: 56, x: 0.68, y: 0.58 },
      { icon: 'ticket-outline' as const, color: '#7B52AB', size: 40, x: 0.55, y: 0.35 },
      { icon: 'briefcase-outline' as const, color: '#2B8A7F', size: 44, x: 0.12, y: 0.55 },
      { icon: 'game-controller-outline' as const, color: '#E0B44E', size: 42, x: 0.78, y: 0.18 },
    ],
    cardGradient: ['#F9E8EC', '#FDF2F4', '#F5D5DC'] as const,
    lottie: 'hangout' as const,
  },
  {
    title: 'Connect\nInstantly',
    description: 'Request access to join activities and meet new people in your area',
    gradient: ['#1A1A2E', '#2D2D4A'] as const,
    bubbles: [
      { icon: 'people-outline' as const, color: '#D4A853', size: 52, x: 0.15, y: 0.2 },
      { icon: 'chatbubble-outline' as const, color: Brand.primary, size: 44, x: 0.72, y: 0.15 },
      { icon: 'heart-outline' as const, color: '#C24B6E', size: 40, x: 0.75, y: 0.5 },
      { icon: 'star-outline' as const, color: '#E8C97A', size: 46, x: 0.1, y: 0.55 },
    ],
    cardGradient: ['#1A1A2E', '#2D2D4A', '#16213E'] as const,
    lottie: 'activity' as const,
  },
  {
    title: 'Build Your\nReputation',
    description: 'Rate and get rated after every interaction to grow your trust score',
    gradient: ['#D4A853', '#B8922E'] as const,
    bubbles: [
      { icon: 'star-outline' as const, color: '#E8C97A', size: 52, x: 0.12, y: 0.15 },
      { icon: 'trophy-outline' as const, color: '#D4A853', size: 48, x: 0.72, y: 0.12 },
      { icon: 'thumbs-up-outline' as const, color: Brand.success, size: 44, x: 0.78, y: 0.48 },
      { icon: 'rocket-outline' as const, color: Brand.primary, size: 46, x: 0.08, y: 0.52 },
    ],
    cardGradient: ['#FEF9E7', '#FFFBEB', '#FEF3C4'] as const,
    lottie: 'success' as const,
  },
];

const CARD_SIZE = width - 48;

const RADIUS_OPTIONS = [
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: '50 km', value: 50 },
];

const TOTAL_STEPS = 5;
const STEP_LABELS = ['Intro', 'Profile', 'Phone', 'Interests', 'Location'];

export default function OnboardingScreen() {
  const router = useRouter();

  // Wizard step (0-based: 0=intro, 1=profile, 2=auth, 3=interests, 4=location)
  const [step, setStep] = useState(0);

  // Step 1: Intro swiper
  const introScrollRef = useRef<ScrollView>(null);
  const [introIndex, setIntroIndex] = useState(0);

  // Step 2: Profile
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');

  // Step 3: Phone auth
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode] = useState('+216');
  const [showVerification, setShowVerification] = useState(false);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const codeInputRefs = useRef<(TextInput | null)[]>([null, null, null, null, null, null]);
  const [authLoading, setAuthLoading] = useState(false);
  const verifyFadeAnim = useRef(new Animated.Value(0)).current;
  const verifySlideAnim = useRef(new Animated.Value(30)).current;

  // Step 4: Interests
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  // Step 5: Location
  const [locationGranted, setLocationGranted] = useState(false);
  const [selectedRadius, setSelectedRadius] = useState(10);

  // Success overlay
  const [showSuccess, setShowSuccess] = useState(false);

  const haptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(style);
  };

  // ============================================
  // NAVIGATION
  // ============================================
  const goNext = useCallback(() => {
    haptic();
    if (step < TOTAL_STEPS - 1) {
      setStep(step + 1);
    } else {
      finishOnboarding();
    }
  }, [step]);

  const goBack = useCallback(() => {
    haptic();
    if (step === 0 && introIndex > 0) {
      const prev = introIndex - 1;
      introScrollRef.current?.scrollTo({ x: prev * width, animated: true });
      setIntroIndex(prev);
    } else if (step > 0) {
      // Reset verification state when going back to auth step
      if (step === 3) {
        // going back from interests to auth — no special handling
      }
      setStep(step - 1);
    } else {
      router.back();
    }
  }, [step, introIndex]);

  const skipIntro = useCallback(() => {
    haptic();
    setStep(1);
  }, []);

  // ============================================
  // STEP 3: Phone Auth handlers
  // ============================================
  const fullPhone = `${countryCode}${phoneNumber.replace(/\s/g, '')}`;

  const handleSendCode = async () => {
    if (phoneNumber.length < 4) return;
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    setAuthLoading(true);
    try {
      await AuthService.sendOtp(fullPhone);
      setShowVerification(true);
      Animated.parallel([
        Animated.timing(verifyFadeAnim, {
          toValue: 1, duration: 400, useNativeDriver: true,
        }),
        Animated.spring(verifySlideAnim, {
          toValue: 0, tension: 60, friction: 10, useNativeDriver: true,
        }),
      ]).start();
      setTimeout(() => codeInputRefs.current[0]?.focus(), 500);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send code');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCodeChange = (text: string, index: number) => {
    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);
    if (text.length === 1 && index < 5) {
      codeInputRefs.current[index + 1]?.focus();
    }
  };

  const handleCodeKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && code[index] === '' && index > 0) {
      codeInputRefs.current[index - 1]?.focus();
      const newCode = [...code];
      newCode[index - 1] = '';
      setCode(newCode);
    }
  };

  const handleVerify = async () => {
    if (!code.every(d => d.length === 1)) return;
    setAuthLoading(true);
    try {
      await AuthService.verifyOtp(fullPhone, code.join(''));
      // Update profile with name/username from step 2
      await ProfileService.updateProfile({ name, username: username || null });
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      goNext();
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Invalid code');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResend = async () => {
    haptic();
    setCode(['', '', '', '', '', '']);
    codeInputRefs.current[0]?.focus();
    try {
      await AuthService.sendOtp(fullPhone);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to resend code');
    }
  };

  // ============================================
  // STEP 4: Interests
  // ============================================
  const toggleInterest = (id: string) => {
    haptic();
    setSelectedInterests(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // ============================================
  // STEP 5: Location
  // ============================================
  const requestLocation = async () => {
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setLocationGranted(true);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        Alert.alert('Location Access', 'You can enable location later in Settings to see nearby content.');
      }
    } catch {
      Alert.alert('Error', 'Could not request location permission.');
    }
  };

  // ============================================
  // FINISH
  // ============================================
  const finishOnboarding = async () => {
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    setShowSuccess(true);

    // Save to local storage
    try {
      Storage.setBool('onboarding_complete', true);
      Storage.setObject('user_interests', selectedInterests);
      Storage.setObject('user_location', { radius: selectedRadius, granted: locationGranted });
    } catch (e) {
      // Silent fail for local storage
    }

    // Save interests + location to Supabase
    try {
      await ProfileService.setInterests(selectedInterests);
      if (locationGranted) {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        await ProfileService.setLocation(
          loc.coords.latitude,
          loc.coords.longitude,
          undefined,
          selectedRadius
        );
      } else {
        await ProfileService.updateProfile({ search_radius_km: selectedRadius });
      }
    } catch (e) {
      // Non-blocking — profile updates can be retried later
    }

    setTimeout(() => {
      router.replace('/(tabs)');
    }, 2200);
  };

  // ============================================
  // CAN PROCEED CHECK
  // ============================================
  const canProceed = (): boolean => {
    switch (step) {
      case 0: return true; // intro — always
      case 1: return name.trim().length >= 2 && username.trim().length >= 2;
      case 2: return code.every(d => d.length === 1); // verified
      case 3: return selectedInterests.length >= 3;
      case 4: return true; // location is optional
      default: return true;
    }
  };

  const getButtonText = (): string => {
    switch (step) {
      case 0: return introIndex === INTRO_PAGES.length - 1 ? 'Continue' : 'Next';
      case 1: return 'Continue';
      case 2: return 'Verify & Continue';
      case 3: return `Continue (${selectedInterests.length} selected)`;
      case 4: return 'Finish Setup';
      default: return 'Next';
    }
  };

  const handleMainButton = () => {
    if (step === 0) {
      if (introIndex < INTRO_PAGES.length - 1) {
        const next = introIndex + 1;
        introScrollRef.current?.scrollTo({ x: next * width, animated: true });
        setIntroIndex(next);
        haptic();
      } else {
        goNext();
      }
    } else if (step === 2) {
      if (!showVerification) {
        handleSendCode();
      } else {
        handleVerify();
      }
    } else {
      goNext();
    }
  };

  // ============================================
  // INTRO SWIPE HANDLER
  // ============================================
  const handleIntroScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    if (index !== introIndex && index >= 0 && index < INTRO_PAGES.length) {
      setIntroIndex(index);
      haptic();
    }
  };

  // ============================================
  // RENDER STEPS
  // ============================================

  const renderIntroStep = () => (
    <View style={{ flex: 1 }}>
      <LinearGradient
        colors={['#FFFFFF', '#F8FAFF', '#F0F4FF']}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={[styles.ambientGlow, { backgroundColor: INTRO_PAGES[introIndex].gradient[0] }]} />

      <ScrollView
        ref={introScrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleIntroScroll}
        scrollEventThrottle={16}
        bounces={false}
        decelerationRate="fast"
        style={styles.scrollView}
      >
        {INTRO_PAGES.map((page, index) => (
          <View key={index} style={styles.introPage}>
            <View style={styles.cardOuter}>
              <LinearGradient
                colors={page.cardGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.illustrationCard}
              >
                <View style={styles.cardOverlay} />
                {page.bubbles.map((bubble, bi) => (
                  <View
                    key={bi}
                    style={[
                      styles.bubble,
                      {
                        width: bubble.size,
                        height: bubble.size,
                        borderRadius: bubble.size / 2,
                        left: bubble.x * (width - 80 - bubble.size),
                        top: bubble.y * (width - 80 - bubble.size),
                      },
                    ]}
                  >
                    <Ionicons name={bubble.icon} size={bubble.size * 0.45} color={bubble.color} />
                  </View>
                ))}
                <View style={styles.centralOrb}>
                  <LottieView
                    source={Animations[page.lottie]}
                    autoPlay
                    loop
                    style={{ width: 160, height: 160 }}
                  />
                  <View style={[styles.orbRing, { borderColor: page.gradient[0] + '20' }]} />
                </View>
              </LinearGradient>
            </View>
            <View style={styles.textContent}>
              <Text style={styles.introTitle}>{page.title}</Text>
              <Text style={styles.introDescription}>{page.description}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Intro dots */}
      <View style={styles.introDots}>
        {INTRO_PAGES.map((_, index) => (
          <View
            key={index}
            style={[styles.dot, introIndex === index && styles.dotActive]}
          >
            {introIndex === index && (
              <LinearGradient
                colors={Brand.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFillObject}
              />
            )}
          </View>
        ))}
      </View>
    </View>
  );

  const renderProfileStep = () => (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.stepScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stepHeader}>
          <LottieView
            source={Animations.signup}
            autoPlay
            loop
            style={{ width: 140, height: 140, alignSelf: 'center' }}
          />
          <Text style={styles.stepTitle}>Set Up Your Profile</Text>
          <Text style={styles.stepSubtitle}>Tell us a bit about yourself</Text>
        </View>

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <BrandAvatar name={name || '?'} size={100} />
          <TouchableOpacity style={styles.cameraOverlay} activeOpacity={0.7}>
            <LinearGradient colors={Brand.gradient} style={styles.cameraButton}>
              <Ionicons name="camera" size={18} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Name input */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>YOUR NAME</Text>
          <TextInput
            style={styles.textInputField}
            placeholder="Full name"
            placeholderTextColor={Colors.textTertiary}
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            returnKeyType="next"
          />
        </View>

        {/* Username input */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>USERNAME</Text>
          <View style={styles.usernameRow}>
            <Text style={styles.atSign}>@</Text>
            <TextInput
              style={[styles.textInputField, { flex: 1 }]}
              placeholder="username"
              placeholderTextColor={Colors.textTertiary}
              value={username}
              onChangeText={(t) => setUsername(t.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
            />
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  const renderAuthStep = () => (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.stepScrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stepHeader}>
          <LottieView
            source={showVerification ? Animations.signup : Animations.welcome}
            autoPlay
            loop
            style={{ width: 140, height: 140, alignSelf: 'center' }}
          />
          <Text style={styles.stepTitle}>Verify Your Phone</Text>
          <Text style={styles.stepSubtitle}>
            {showVerification
              ? 'Enter the code we sent you'
              : 'We\'ll send you a verification code'}
          </Text>
        </View>

        {/* Phone input */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>PHONE NUMBER</Text>
          <View style={styles.phoneRow}>
            <TouchableOpacity style={styles.countryCodeButton} activeOpacity={0.7}>
              <Text style={styles.flagText}>{'\uD83C\uDDF9\uD83C\uDDF3'}</Text>
              <Text style={styles.countryCodeText}>{countryCode}</Text>
              <Ionicons name="chevron-down" size={14} color={Colors.textTertiary} />
            </TouchableOpacity>
            <TextInput
              style={styles.phoneInput}
              placeholder="XX XXX XXX"
              placeholderTextColor={Colors.textTertiary}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              maxLength={12}
            />
          </View>
        </View>

        {/* Send code button (only if not yet in verification mode) */}
        {!showVerification && (
          <TouchableOpacity
            onPress={handleSendCode}
            activeOpacity={0.85}
            disabled={phoneNumber.length < 4}
            style={styles.inlineButtonWrap}
          >
            <LinearGradient
              colors={phoneNumber.length >= 4 ? Brand.gradient : [Colors.border, Colors.border]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.inlineButton}
            >
              <Text style={[styles.inlineButtonText, phoneNumber.length < 4 && { color: Colors.textTertiary }]}>
                Send Code
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Verification section */}
        {showVerification && (
          <Animated.View style={{ opacity: verifyFadeAnim, transform: [{ translateY: verifySlideAnim }] }}>
            <View style={styles.dividerLine} />
            <Text style={styles.verifyTitle}>Verification Code</Text>
            <Text style={styles.verifySubtitle}>Sent to {countryCode} {phoneNumber}</Text>

            <View style={styles.codeRow}>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <TextInput
                  key={index}
                  ref={(ref) => { codeInputRefs.current[index] = ref; }}
                  style={[styles.codeInput, code[index].length > 0 && styles.codeInputFilled]}
                  value={code[index]}
                  onChangeText={(text) => handleCodeChange(text, index)}
                  onKeyPress={({ nativeEvent }) => handleCodeKeyPress(nativeEvent.key, index)}
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                />
              ))}
            </View>

            <TouchableOpacity onPress={handleResend} activeOpacity={0.7} style={styles.resendButton}>
              <Text style={styles.resendText}>
                Didn't get a code?{' '}
                <Text style={styles.resendLink}>Resend</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );

  const renderInterestsStep = () => (
    <ScrollView
      contentContainerStyle={styles.stepScrollContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.stepHeader}>
        <Text style={styles.stepTitle}>What Are You Into?</Text>
        <Text style={styles.stepSubtitle}>
          Pick at least 3 to personalize your feed
        </Text>
      </View>

      <View style={styles.interestsGrid}>
        {INTEREST_TOPICS.map((item) => {
          const selected = selectedInterests.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => toggleInterest(item.id)}
              activeOpacity={0.7}
              style={[
                styles.interestChip,
                selected && styles.interestChipSelected,
              ]}
            >
              {selected && (
                <LinearGradient
                  colors={Brand.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={StyleSheet.absoluteFillObject}
                />
              )}
              <Ionicons
                name={item.icon as any}
                size={18}
                color={selected ? '#FFFFFF' : Brand.primary}
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.interestLabel, selected && styles.interestLabelSelected]}>
                {item.label}
              </Text>
              {selected && (
                <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" style={{ marginLeft: 4 }} />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.interestCounter}>
        <Text style={styles.interestCountText}>
          {selectedInterests.length < 3
            ? `Select ${3 - selectedInterests.length} more`
            : `${selectedInterests.length} interests selected`}
        </Text>
      </View>
    </ScrollView>
  );

  const renderLocationStep = () => (
    <ScrollView
      contentContainerStyle={[styles.stepScrollContent, { alignItems: 'center' }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.stepHeader}>
        <View style={styles.locationIconWrap}>
          <LinearGradient colors={Brand.gradient} style={styles.locationIconCircle}>
            <Ionicons name="location" size={44} color="#FFFFFF" />
          </LinearGradient>
        </View>
        <Text style={styles.stepTitle}>Enable Location</Text>
        <Text style={styles.stepSubtitle}>
          See what's happening near you and discover nearby stories
        </Text>
      </View>

      {/* Enable location button */}
      {!locationGranted ? (
        <TouchableOpacity
          onPress={requestLocation}
          activeOpacity={0.85}
          style={styles.locationEnableWrap}
        >
          <LinearGradient
            colors={Brand.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.locationEnableBtn}
          >
            <Ionicons name="navigate" size={20} color="#FFFFFF" />
            <Text style={styles.locationEnableText}>Enable Location</Text>
          </LinearGradient>
        </TouchableOpacity>
      ) : (
        <View style={styles.locationGrantedBadge}>
          <Ionicons name="checkmark-circle" size={24} color={Brand.success} />
          <Text style={styles.locationGrantedText}>Location enabled</Text>
        </View>
      )}

      {/* Radius picker */}
      <View style={styles.radiusSection}>
        <Text style={styles.radiusSectionTitle}>Discovery Radius</Text>
        <Text style={styles.radiusSectionSubtitle}>How far should we look for stories?</Text>
        <View style={styles.radiusPills}>
          {RADIUS_OPTIONS.map((opt) => {
            const active = selectedRadius === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => { setSelectedRadius(opt.value); haptic(); }}
                activeOpacity={0.7}
                style={[styles.radiusPill, active && styles.radiusPillActive]}
              >
                {active && (
                  <LinearGradient
                    colors={Brand.gradient}
                    style={StyleSheet.absoluteFillObject}
                  />
                )}
                <Text style={[styles.radiusPillText, active && styles.radiusPillTextActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Skip location note */}
      {!locationGranted && (
        <Text style={styles.locationSkipNote}>
          You can skip this and enable location later in Settings
        </Text>
      )}
    </ScrollView>
  );

  // ============================================
  // SUCCESS OVERLAY
  // ============================================
  if (showSuccess) {
    return (
      <View style={styles.successOverlay}>
        <LinearGradient
          colors={Brand.gradient}
          style={StyleSheet.absoluteFillObject}
        />
        <LottieView
          source={Animations.success}
          autoPlay
          loop={false}
          style={{ width: 200, height: 200 }}
        />
        <Text style={styles.successTitle}>You're All Set!</Text>
        <Text style={styles.successSubtitle}>Welcome to TawTaw, {name || 'Explorer'}</Text>
      </View>
    );
  }

  // ============================================
  // MAIN RENDER
  // ============================================
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[Colors.background, '#FFFFFF']}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Top bar */}
      <View style={styles.topBar}>
        {/* Back / empty */}
        <View style={styles.topBarLeft}>
          {(step > 0 || introIndex > 0) && (
            <TouchableOpacity onPress={goBack} activeOpacity={0.7} style={styles.backBtn}>
              <View style={styles.backBtnCircle}>
                <Ionicons name="chevron-back" size={22} color={Colors.text} />
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Step indicator */}
        {step > 0 && (
          <View style={styles.stepIndicator}>
            {Array.from({ length: TOTAL_STEPS - 1 }).map((_, i) => (
              <View
                key={i}
                style={[
                  styles.stepDot,
                  (i + 1) <= step && styles.stepDotActive,
                  (i + 1) === step && styles.stepDotCurrent,
                ]}
              >
                {(i + 1) <= step && (
                  <LinearGradient
                    colors={Brand.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={StyleSheet.absoluteFillObject}
                  />
                )}
              </View>
            ))}
          </View>
        )}

        {/* Skip (only on intro) */}
        <View style={styles.topBarRight}>
          {step === 0 && (
            <TouchableOpacity onPress={skipIntro} activeOpacity={0.7} style={styles.skipButton}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Step content */}
      <View style={{ flex: 1 }}>
        {step === 0 && renderIntroStep()}
        {step === 1 && renderProfileStep()}
        {step === 2 && renderAuthStep()}
        {step === 3 && renderInterestsStep()}
        {step === 4 && renderLocationStep()}
      </View>

      {/* Bottom CTA (not on intro when swiping, not on auth before verification) */}
      {!(step === 2 && !showVerification) && (
        <View style={styles.bottomSection}>
          <TouchableOpacity
            onPress={handleMainButton}
            activeOpacity={0.85}
            disabled={step !== 0 && step !== 2 && !canProceed()}
            style={styles.buttonTouchable}
          >
            <LinearGradient
              colors={
                (step === 0 || canProceed())
                  ? Brand.gradient
                  : [Colors.border, Colors.border]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.nextButton}
            >
              <Text
                style={[
                  styles.nextButtonText,
                  step !== 0 && !canProceed() && { color: Colors.textTertiary },
                ]}
              >
                {getButtonText()}
              </Text>
              <View style={styles.buttonIconCircle}>
                <Ionicons
                  name={step === TOTAL_STEPS - 1 ? 'checkmark' : 'arrow-forward'}
                  size={18}
                  color="#FFFFFF"
                />
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ============================================
// STYLES
// ============================================
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  // Top bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 62 : 46,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.sm,
    zIndex: 10,
  },
  topBarLeft: {
    width: 60,
    alignItems: 'flex-start',
  },
  topBarRight: {
    width: 60,
    alignItems: 'flex-end',
  },
  backBtn: {},
  backBtnCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Brand.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.borderLight,
    ...Shadows.sm,
  },
  skipButton: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  skipText: {
    fontSize: 16,
    fontFamily: Font.semibold,
    color: Colors.primary,
  },

  // Step indicator
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    overflow: 'hidden',
    width: 24,
  },
  stepDotActive: {
    backgroundColor: 'transparent',
  },
  stepDotCurrent: {
    width: 36,
  },

  // Intro step
  ambientGlow: {
    position: 'absolute',
    top: height * 0.12,
    alignSelf: 'center',
    width: width * 1.4,
    height: width * 1.4,
    borderRadius: width * 0.7,
    opacity: 0.06,
  },
  scrollView: {
    flex: 1,
  },
  introPage: {
    width,
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  cardOuter: {
    width: CARD_SIZE,
    height: CARD_SIZE,
    borderRadius: BorderRadius.card,
    ...Shadows.lg,
    shadowColor: Brand.primary,
    shadowOpacity: 0.12,
    marginBottom: 32,
  },
  illustrationCard: {
    width: '100%',
    height: '100%',
    borderRadius: BorderRadius.card,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.7)',
  },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  bubble: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
    shadowOpacity: 0.1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    zIndex: 2,
  },
  centralOrb: {
    position: 'absolute',
    alignSelf: 'center',
    top: '50%',
    left: '50%',
    marginLeft: -44,
    marginTop: -44,
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  orbRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
  },
  textContent: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  introTitle: {
    fontSize: 32,
    fontFamily: Font.displayBold,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    letterSpacing: -0.5,
    lineHeight: 40,
  },
  introDescription: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: Spacing.md,
  },
  introDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  dotActive: {
    width: 32,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'transparent',
  },

  // Step content shared
  stepScrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: 120,
  },
  stepHeader: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.xxl,
    alignItems: 'center',
  },
  stepTitle: {
    fontSize: 28,
    fontFamily: Font.displayBold,
    color: Colors.text,
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: Spacing.sm,
  },
  stepSubtitle: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },

  // Profile step
  avatarSection: {
    alignSelf: 'center',
    marginBottom: Spacing.xxl,
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    right: -4,
  },
  cameraButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },

  // Input card
  inputCard: {
    backgroundColor: Brand.surface,
    borderRadius: BorderRadius.card,
    padding: 20,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.5)',
    ...Shadows.sm,
  },
  inputLabel: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  textInputField: {
    fontSize: 18,
    fontFamily: Font.medium,
    color: Colors.text,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  usernameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  atSign: {
    fontSize: 18,
    fontFamily: Font.semibold,
    color: Brand.primary,
    marginRight: 4,
  },

  // Phone auth
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  countryCodeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceSecondary,
    paddingHorizontal: Spacing.lg,
    height: 56,
    gap: 6,
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  flagText: { fontSize: 18 },
  countryCodeText: {
    fontSize: 16,
    fontFamily: Font.semibold,
    color: Colors.text,
  },
  phoneInput: {
    flex: 1,
    fontSize: 18,
    fontFamily: Font.medium,
    color: Colors.text,
    paddingHorizontal: Spacing.lg,
    height: 56,
    letterSpacing: 1.5,
  },
  inlineButtonWrap: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
  },
  inlineButton: {
    height: 54,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineButtonText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  dividerLine: {
    height: 1,
    backgroundColor: Colors.textTertiary,
    opacity: 0.3,
    marginVertical: 24,
  },
  verifyTitle: {
    fontSize: 20,
    fontFamily: Font.displaySemiBold,
    color: Colors.text,
    marginBottom: 4,
  },
  verifySubtitle: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: Colors.textSecondary,
    marginBottom: 24,
    lineHeight: 20,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginBottom: Spacing.xxl,
  },
  codeInput: {
    flex: 1,
    height: 64,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: 24,
    fontFamily: Font.bold,
    color: Colors.text,
    textAlign: 'center',
  },
  codeInputFilled: {
    borderColor: Colors.primary,
    borderWidth: 2,
    backgroundColor: '#FDF2F4',
    ...Shadows.md,
    shadowColor: Colors.primary,
    shadowOpacity: 0.15,
  },
  resendButton: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  resendText: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: Colors.textSecondary,
  },
  resendLink: {
    color: Colors.primary,
    fontFamily: Font.semibold,
  },

  // Interests step
  interestsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  interestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.surface,
    borderWidth: 1.5,
    borderColor: Brand.borderLight,
    overflow: 'hidden',
  },
  interestChipSelected: {
    borderColor: Brand.primary,
    borderWidth: 1.5,
  },
  interestLabel: {
    fontSize: 14,
    fontFamily: Font.semibold,
    color: Brand.text,
  },
  interestLabelSelected: {
    color: '#FFFFFF',
  },
  interestCounter: {
    alignItems: 'center',
    marginTop: Spacing.xxl,
  },
  interestCountText: {
    fontSize: 14,
    fontFamily: Font.medium,
    color: Colors.textSecondary,
  },

  // Location step
  locationIconWrap: {
    marginBottom: Spacing.xl,
  },
  locationIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
    shadowColor: Brand.primary,
    shadowOpacity: 0.25,
  },
  locationEnableWrap: {
    width: '100%',
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    marginBottom: Spacing.xxl,
    ...Shadows.colored(Brand.primary),
  },
  locationEnableBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 56,
    borderRadius: BorderRadius.xl,
    gap: 10,
  },
  locationEnableText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  locationGrantedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Brand.successLight,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.xxl,
  },
  locationGrantedText: {
    fontSize: 16,
    fontFamily: Font.semibold,
    color: Brand.success,
  },
  radiusSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  radiusSectionTitle: {
    fontSize: 18,
    fontFamily: Font.displaySemiBold,
    color: Colors.text,
    marginBottom: 4,
  },
  radiusSectionSubtitle: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
  },
  radiusPills: {
    flexDirection: 'row',
    gap: 10,
  },
  radiusPill: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BorderRadius.full,
    backgroundColor: Brand.surface,
    borderWidth: 1.5,
    borderColor: Brand.borderLight,
    overflow: 'hidden',
  },
  radiusPillActive: {
    borderColor: Brand.primary,
  },
  radiusPillText: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: Brand.text,
  },
  radiusPillTextActive: {
    color: '#FFFFFF',
  },
  locationSkipNote: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: Spacing.lg,
  },

  // Bottom CTA
  bottomSection: {
    paddingBottom: Platform.OS === 'ios' ? 42 : 28,
    paddingHorizontal: 24,
    paddingTop: Spacing.md,
  },
  buttonTouchable: {
    width: '100%',
    ...Shadows.colored(Brand.primary),
    borderRadius: BorderRadius.xl,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: BorderRadius.xl,
    gap: 10,
  },
  nextButtonText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  buttonIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Success overlay
  successOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 32,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    marginTop: Spacing.xl,
    letterSpacing: -0.5,
  },
  successSubtitle: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: Spacing.sm,
  },
});

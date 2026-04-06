import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Dimensions,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';
import { MotiView } from 'moti';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Brand, Colors, Spacing, BorderRadius, Shadows, Font } from '../constants/theme';
import { Animations } from '../components/ui/LottieAnimations';
import BrandLogo from '../components/icons/BrandLogo';
import BrandButton from '../components/ui/BrandButton';
import { AuthService } from '../services/auth';

const { width, height } = Dimensions.get('window');

// ─── Resend countdown timer ────────────────────────────────────────────────
function ResendTimer({
  onResend,
  initialSeconds = 60,
}: {
  onResend: () => void;
  initialSeconds?: number;
}) {
  const [seconds, setSeconds] = useState(initialSeconds);

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [seconds]);

  const handleResend = () => {
    setSeconds(initialSeconds);
    onResend();
  };

  if (seconds > 0) {
    return (
      <Text style={timerStyles.base}>
        Resend code in{' '}
        <Text style={timerStyles.count}>
          {String(Math.floor(seconds / 60)).padStart(2, '0')}:
          {String(seconds % 60).padStart(2, '0')}
        </Text>
      </Text>
    );
  }

  return (
    <TouchableOpacity onPress={handleResend} activeOpacity={0.7}>
      <Text style={timerStyles.base}>
        Didn't receive a code?{' '}
        <Text style={timerStyles.link}>Resend code</Text>
      </Text>
    </TouchableOpacity>
  );
}

const timerStyles = StyleSheet.create({
  base: {
    fontSize: 14,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
  },
  count: {
    fontFamily: Font.bold,
    color: Brand.accent,
  },
  link: {
    fontFamily: Font.semibold,
    color: Brand.primaryLight,
  },
});

// ─── Main Screen ───────────────────────────────────────────────────────────
export default function AuthScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('+216');
  const [showVerification, setShowVerification] = useState(false);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const codeInputRefs = useRef<(TextInput | null)[]>([null, null, null, null, null, null]);
  const [loading, setLoading] = useState(false);
  const [phoneFocused, setPhoneFocused] = useState(false);
  const [activeOtpIndex, setActiveOtpIndex] = useState<number | null>(null);

  // Legacy Animated API kept for the slide-in transition (same as original)
  const verifyFadeAnim = useRef(new Animated.Value(0)).current;
  const verifySlideAnim = useRef(new Animated.Value(30)).current;

  const fullPhone = `${countryCode}${phoneNumber.replace(/\s/g, '')}`;

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleSendCode = async () => {
    const digits = phoneNumber.replace(/\s/g, '');
    if (digits.length < 8 || !/^\d+$/.test(digits)) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    setLoading(true);
    try {
      await AuthService.sendOtp(fullPhone);
      setShowVerification(true);
      Animated.parallel([
        Animated.timing(verifyFadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(verifySlideAnim, {
          toValue: 0,
          tension: 60,
          friction: 10,
          useNativeDriver: true,
        }),
      ]).start();
      setTimeout(() => {
        codeInputRefs.current[0]?.focus();
      }, 500);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send code');
    } finally {
      setLoading(false);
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
    const fullCode = code.join('');
    if (fullCode.length < 6) return;

    setLoading(true);
    try {
      await AuthService.verifyOtp(fullPhone, fullCode);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.replace('/(tabs)');
    } catch (err: any) {
      Alert.alert('Verification Failed', err.message || 'Invalid code');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setCode(['', '', '', '', '', '']);
    codeInputRefs.current[0]?.focus();
    try {
      await AuthService.sendOtp(fullPhone);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to resend code');
    }
  };

  const isPhoneReady = phoneNumber.replace(/\s/g, '').length >= 8;
  const isCodeComplete = code.every((digit) => digit.length === 1);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* ── Branded background image ── */}
      <Image
        source={require('@/assets/images/bg-branded.jpeg')}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        pointerEvents="none"
      />

      {/* ── Dark gradient overlay for readability ── */}
      <LinearGradient
        colors={['rgba(42,21,32,0.72)', 'rgba(42,21,32,0.88)', '#2A1520']}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* ── Atmospheric orbs ── */}
      <View
        style={[styles.orb, styles.orbTopRight]}
        pointerEvents="none"
      />
      <View
        style={[styles.orb, styles.orbBottomLeft]}
        pointerEvents="none"
      />
      <View
        style={[styles.orb, styles.orbCenter]}
        pointerEvents="none"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top + 16, 44), paddingBottom: Math.max(insets.bottom + 24, 40) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Back Button ── */}
        <MotiView
          from={{ opacity: 0, translateX: -12 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={{ type: 'spring', damping: 18, stiffness: 140, delay: 80 }}
          style={styles.backButtonWrap}
        >
          <TouchableOpacity
            onPress={() => (router.canGoBack() ? router.back() : router.push('/onboarding'))}
            activeOpacity={0.75}
          >
            <View style={styles.backButtonCircle}>
              <Ionicons name="chevron-back" size={20} color="rgba(255,255,255,0.9)" />
            </View>
          </TouchableOpacity>
        </MotiView>

        {/* ── Hero Section ── */}
        <MotiView
          from={{ opacity: 0, translateY: -16 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: 'spring', damping: 20, stiffness: 120, delay: 120 }}
          style={styles.heroSection}
        >
          {/* Brand logo mark centred above animation */}
          <View style={styles.logoRow}>
            <BrandLogo size="lg" showText={false} />
          </View>

          <LottieView
            source={showVerification ? Animations.signup : Animations.welcome}
            autoPlay
            loop
            style={styles.lottie}
          />

          <Text style={styles.heroTitle}>
            {showVerification ? 'Verify your\nnumber' : 'Welcome to\nTawTaw'}
          </Text>
          <Text style={styles.heroSubtitle}>
            {showVerification
              ? `We sent a 6-digit code to\n${countryCode} ${phoneNumber}`
              : 'Enter your phone number to\njoin your circle'}
          </Text>
        </MotiView>

        {/* ═══════════════════════════════════════
            PHONE INPUT STEP
        ════════════════════════════════════════ */}
        {!showVerification && (
          <>
            {/* Glass card */}
            <MotiView
              from={{ opacity: 0, translateY: 24 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', damping: 20, stiffness: 130, delay: 200 }}
            >
              <View style={styles.glassCard}>
                {/* Card inner shine */}
                <LinearGradient
                  colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0)']}
                  locations={[0, 0.4, 1]}
                  style={[StyleSheet.absoluteFillObject, { borderRadius: BorderRadius.card }]}
                  pointerEvents="none"
                />

                <Text style={styles.inputLabel}>PHONE NUMBER</Text>

                <View
                  style={[
                    styles.phoneRow,
                    phoneFocused && styles.phoneRowFocused,
                  ]}
                >
                  {/* Country code pill */}
                  <TouchableOpacity
                    style={styles.countryPill}
                    activeOpacity={0.75}
                  >
                    <Text style={styles.flagText}>{'\uD83C\uDDF9\uD83C\uDDF3'}</Text>
                    <Text style={styles.countryCodeText}>{countryCode}</Text>
                    <Ionicons name="chevron-down" size={13} color="rgba(255,255,255,0.45)" />
                  </TouchableOpacity>

                  {/* Separator */}
                  <View style={styles.phoneSeparator} />

                  <TextInput
                    style={styles.phoneInput}
                    placeholder="XX XXX XXX"
                    placeholderTextColor="rgba(255,255,255,0.28)"
                    value={phoneNumber}
                    onChangeText={setPhoneNumber}
                    onFocus={() => setPhoneFocused(true)}
                    onBlur={() => setPhoneFocused(false)}
                    keyboardType="phone-pad"
                    maxLength={12}
                    autoFocus
                    selectionColor={Brand.primaryLight}
                  />
                </View>

                {/* Border glow overlay when focused */}
                {phoneFocused && (
                  <View
                    style={[StyleSheet.absoluteFillObject, styles.glassCardFocusRing]}
                    pointerEvents="none"
                  />
                )}
              </View>
            </MotiView>

            {/* Send Code CTA */}
            <MotiView
              from={{ opacity: 0, translateY: 16 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', damping: 18, stiffness: 130, delay: 300 }}
              style={styles.ctaWrap}
            >
              <BrandButton
                title="Send Code"
                onPress={handleSendCode}
                disabled={!isPhoneReady}
                loading={loading}
                fullWidth
                size="lg"
              />
            </MotiView>

            {/* Terms note */}
            <MotiView
              from={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: 'timing', duration: 500, delay: 440 }}
            >
              <Text style={styles.termsNote}>
                By continuing you agree to our{' '}
                <Text style={styles.termsLink}>Terms of Service</Text>
                {' '}and{' '}
                <Text style={styles.termsLink}>Privacy Policy</Text>
              </Text>
            </MotiView>
          </>
        )}

        {/* ═══════════════════════════════════════
            OTP VERIFICATION STEP
        ════════════════════════════════════════ */}
        {showVerification && (
          <Animated.View
            style={{
              opacity: verifyFadeAnim,
              transform: [{ translateY: verifySlideAnim }],
            }}
          >
            {/* OTP digit boxes */}
            <MotiView
              from={{ opacity: 0, translateY: 20 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', damping: 18, stiffness: 130, delay: 60 }}
            >
              <View style={styles.codeRow}>
                {[0, 1, 2, 3, 4, 5].map((index) => {
                  const isActive = activeOtpIndex === index;
                  const isFilled = code[index].length > 0;

                  return (
                    <View key={index} style={styles.codeBoxWrap}>
                      {/* Active glow ring */}
                      {isActive && (
                        <LinearGradient
                          colors={[Brand.primaryLight, Brand.primary]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.codeBoxGlowRing}
                          pointerEvents="none"
                        />
                      )}

                      <TextInput
                        ref={(ref) => { codeInputRefs.current[index] = ref; }}
                        style={[
                          styles.codeInput,
                          isFilled && styles.codeInputFilled,
                          isActive && styles.codeInputActive,
                        ]}
                        value={code[index]}
                        onChangeText={(text) => handleCodeChange(text, index)}
                        onKeyPress={({ nativeEvent }) =>
                          handleCodeKeyPress(nativeEvent.key, index)
                        }
                        onFocus={() => setActiveOtpIndex(index)}
                        onBlur={() => setActiveOtpIndex(null)}
                        keyboardType="number-pad"
                        maxLength={1}
                        selectTextOnFocus
                        selectionColor={Brand.primaryLight}
                      />
                    </View>
                  );
                })}
              </View>
            </MotiView>

            {/* Verify CTA */}
            <MotiView
              from={{ opacity: 0, translateY: 14 }}
              animate={{ opacity: 1, translateY: 0 }}
              transition={{ type: 'spring', damping: 18, stiffness: 130, delay: 140 }}
              style={styles.ctaWrap}
            >
              <BrandButton
                title="Verify"
                onPress={handleVerify}
                disabled={!isCodeComplete}
                loading={loading}
                fullWidth
                size="lg"
              />
            </MotiView>

            {/* Resend section */}
            <MotiView
              from={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: 'timing', duration: 500, delay: 260 }}
              style={styles.resendWrap}
            >
              <ResendTimer onResend={handleResend} />
            </MotiView>

            {/* Change number */}
            <MotiView
              from={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ type: 'timing', duration: 500, delay: 340 }}
              style={styles.changeNumberWrap}
            >
              <TouchableOpacity
                onPress={() => {
                  setShowVerification(false);
                  setCode(['', '', '', '', '', '']);
                  verifyFadeAnim.setValue(0);
                  verifySlideAnim.setValue(30);
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.changeNumberText}>
                  <Ionicons name="arrow-back-outline" size={13} color="rgba(255,255,255,0.4)" />
                  {'  '}Change number
                </Text>
              </TouchableOpacity>
            </MotiView>
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2A1520',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.screen,
  },

  // ── Atmospheric orbs ────────────────────────────────────────────────────
  orb: {
    position: 'absolute',
    borderRadius: BorderRadius.full,
    pointerEvents: 'none',
  } as any,
  orbTopRight: {
    width: 260,
    height: 260,
    top: -80,
    right: -80,
    backgroundColor: Brand.primary + '22',
  },
  orbBottomLeft: {
    width: 200,
    height: 200,
    bottom: 80,
    left: -60,
    backgroundColor: Brand.accent + '14',
  },
  orbCenter: {
    width: 320,
    height: 320,
    top: height * 0.25,
    left: width / 2 - 160,
    backgroundColor: Brand.primaryDark + '10',
  },

  // ── Back button ─────────────────────────────────────────────────────────
  backButtonWrap: {
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  backButtonCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Hero ─────────────────────────────────────────────────────────────────
  heroSection: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoRow: {
    marginBottom: 4,
  },
  lottie: {
    width: 140,
    height: 140,
    marginBottom: -8,
  },
  heroTitle: {
    fontSize: 34,
    fontFamily: Font.displayBold,
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.5,
    lineHeight: 40,
    marginBottom: 10,
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.55)',
    textAlign: 'center',
    lineHeight: 22,
  },

  // ── Glass input card ─────────────────────────────────────────────────────
  glassCard: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: BorderRadius.card,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  glassCardFocusRing: {
    borderRadius: BorderRadius.card,
    borderWidth: 1.5,
    borderColor: Brand.primaryLight + '60',
  },
  inputLabel: {
    fontSize: 11,
    fontFamily: Font.bold,
    color: 'rgba(255,255,255,0.4)',
    marginBottom: 14,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
  },
  phoneRowFocused: {
    borderColor: Brand.primaryLight + '70',
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 56,
    gap: 6,
  },
  flagText: {
    fontSize: 18,
  },
  countryCodeText: {
    fontSize: 15,
    fontFamily: Font.semibold,
    color: 'rgba(255,255,255,0.85)',
  },
  phoneSeparator: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  phoneInput: {
    flex: 1,
    fontSize: 18,
    fontFamily: Font.medium,
    color: '#FFFFFF',
    paddingHorizontal: Spacing.lg,
    height: 56,
    letterSpacing: 2,
  },

  // ── CTA / terms ──────────────────────────────────────────────────────────
  ctaWrap: {
    marginBottom: 16,
  },
  termsNote: {
    fontSize: 12,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.32)',
    textAlign: 'center',
    lineHeight: 18,
  },
  termsLink: {
    color: 'rgba(255,255,255,0.55)',
    fontFamily: Font.semibold,
  },

  // ── OTP boxes ────────────────────────────────────────────────────────────
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 28,
  },
  codeBoxWrap: {
    flex: 1,
    position: 'relative',
  },
  codeBoxGlowRing: {
    position: 'absolute',
    inset: -2,
    borderRadius: BorderRadius.md + 2,
    zIndex: 0,
    padding: 2,
  },
  codeInput: {
    height: 62,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    fontSize: 24,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    textAlign: 'center',
    zIndex: 1,
  },
  codeInputActive: {
    backgroundColor: 'rgba(240,109,100,0.12)',
    borderColor: Brand.primaryLight,
    borderWidth: 2,
  },
  codeInputFilled: {
    backgroundColor: 'rgba(240,109,100,0.15)',
    borderColor: Brand.primary,
    borderWidth: 1.5,
  },

  // ── Resend / change number ───────────────────────────────────────────────
  resendWrap: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  changeNumberWrap: {
    alignItems: 'center',
    paddingBottom: 8,
  },
  changeNumberText: {
    fontSize: 13,
    fontFamily: Font.regular,
    color: 'rgba(255,255,255,0.35)',
  },
});

import React, { useState, useRef } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';
import { Brand, Colors, Spacing, BorderRadius, Shadows, Font } from '../constants/theme';
import { Animations } from '../components/ui/LottieAnimations';
import { AuthService } from '../services/auth';

const { width } = Dimensions.get('window');

export default function AuthScreen() {
  const router = useRouter();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('+216');
  const [showVerification, setShowVerification] = useState(false);
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const codeInputRefs = useRef<(TextInput | null)[]>([null, null, null, null, null, null]);
  const [loading, setLoading] = useState(false);

  const verifyFadeAnim = useRef(new Animated.Value(0)).current;
  const verifySlideAnim = useRef(new Animated.Value(30)).current;

  const fullPhone = `${countryCode}${phoneNumber.replace(/\s/g, '')}`;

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

  const isCodeComplete = code.every((digit) => digit.length === 1);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Background gradient */}
      <LinearGradient
        colors={[Brand.primary + '0A', 'transparent']}
        style={styles.topGradient}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back Button */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => (router.canGoBack() ? router.back() : router.push('/onboarding'))}
          activeOpacity={0.7}
        >
          <View style={styles.backButtonCircle}>
            <Ionicons name="chevron-back" size={22} color={Colors.text} />
          </View>
        </TouchableOpacity>

        {/* Header with Lottie */}
        <View style={styles.headerSection}>
          <LottieView
            source={showVerification ? Animations.signup : Animations.welcome}
            autoPlay
            loop
            style={{ width: 160, height: 160, alignSelf: 'center', marginBottom: -8 }}
          />
          <View style={styles.titleRow}>
            <Text style={styles.title}>Welcome to </Text>
            <LinearGradient
              colors={Brand.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.titleGradientBg}
            >
              <Text style={styles.titleAccent}>TawTaw</Text>
            </LinearGradient>
          </View>
          <Text style={styles.subtitle}>
            {showVerification
              ? 'Enter the code we sent you'
              : 'Enter your phone number to get started'}
          </Text>
        </View>

        {/* Phone Input Card */}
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
              autoFocus
            />
          </View>
        </View>

        {/* Send Code Button */}
        {!showVerification && (
          <View style={styles.buttonSection}>
            <TouchableOpacity
              onPress={handleSendCode}
              activeOpacity={0.85}
              disabled={phoneNumber.replace(/\s/g, '').length < 8 || loading}
              style={styles.buttonTouchable}
            >
              <LinearGradient
                colors={
                  phoneNumber.replace(/\s/g, '').length >= 8
                    ? Brand.gradient
                    : [Colors.border, Colors.border]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.sendCodeButton,
                  phoneNumber.length >= 4 && styles.sendCodeButtonActive,
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text
                    style={[
                      styles.sendCodeText,
                      phoneNumber.replace(/\s/g, '').length < 8 && styles.sendCodeTextDisabled,
                    ]}
                  >
                    Send Code
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}

        {/* Divider */}
        {showVerification && (
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
          </View>
        )}

        {/* Verification Section */}
        {showVerification && (
          <Animated.View
            style={[
              styles.verificationSection,
              {
                opacity: verifyFadeAnim,
                transform: [{ translateY: verifySlideAnim }],
              },
            ]}
          >
            <Text style={styles.verificationTitle}>Verify Code</Text>
            <Text style={styles.verificationSubtitle}>
              Sent to {countryCode} {phoneNumber}
            </Text>

            {/* Code Input Boxes */}
            <View style={styles.codeRow}>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <TextInput
                  key={index}
                  ref={(ref) => {
                    codeInputRefs.current[index] = ref;
                  }}
                  style={[
                    styles.codeInput,
                    code[index].length > 0 && styles.codeInputFilled,
                  ]}
                  value={code[index]}
                  onChangeText={(text) => handleCodeChange(text, index)}
                  onKeyPress={({ nativeEvent }) =>
                    handleCodeKeyPress(nativeEvent.key, index)
                  }
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                />
              ))}
            </View>

            {/* Verify Button */}
            <TouchableOpacity
              onPress={handleVerify}
              activeOpacity={0.85}
              disabled={!isCodeComplete || loading}
              style={styles.buttonTouchable}
            >
              <LinearGradient
                colors={
                  isCodeComplete
                    ? Brand.gradient
                    : [Colors.border, Colors.border]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.verifyButton,
                  isCodeComplete && styles.sendCodeButtonActive,
                ]}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text
                    style={[
                      styles.verifyButtonText,
                      !isCodeComplete && styles.sendCodeTextDisabled,
                    ]}
                  >
                    Verify
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Resend Code */}
            <TouchableOpacity
              onPress={handleResend}
              activeOpacity={0.7}
              style={styles.resendButton}
            >
              <Text style={styles.resendText}>
                Didn't receive a code?{' '}
                <Text style={styles.resendLink}>Resend code</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 280,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 40,
  },

  // Back button
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 28,
  },
  backButtonCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Brand.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.borderLight,
    ...Shadows.sm,
  },

  // Header
  headerSection: {
    marginBottom: 28,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 28,
    fontFamily: Font.displayBold,
    color: Colors.text,
    letterSpacing: -0.3,
  },
  titleGradientBg: {
    borderRadius: 4,
    paddingHorizontal: 2,
  },
  titleAccent: {
    fontSize: 28,
    fontFamily: Font.displayExtraBold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: Font.regular,
    color: Colors.textSecondary,
    lineHeight: 24,
  },

  // Input card - glassmorphic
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
  flagText: {
    fontSize: 18,
  },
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

  // Buttons
  buttonSection: {
    marginTop: Spacing.sm,
  },
  buttonTouchable: {
    width: '100%',
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
  },
  sendCodeButton: {
    height: 54,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendCodeButtonActive: {
    ...Shadows.lg,
    shadowColor: Brand.primary,
    shadowOpacity: 0.25,
  },
  sendCodeText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  sendCodeTextDisabled: {
    color: Colors.textTertiary,
  },

  // Divider
  dividerRow: {
    paddingVertical: 24,
    opacity: 0.3,
  },
  dividerLine: {
    height: 1,
    backgroundColor: Colors.textTertiary,
  },

  // Verification
  verificationSection: {
    marginTop: 0,
  },
  verificationTitle: {
    fontSize: 20,
    fontFamily: Font.displaySemiBold,
    color: Colors.text,
    marginBottom: 4,
  },
  verificationSubtitle: {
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
  verifyButton: {
    height: 54,
    borderRadius: BorderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyButtonText: {
    fontSize: 17,
    fontFamily: Font.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  resendButton: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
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
});

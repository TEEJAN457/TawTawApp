import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import LottieView from 'lottie-react-native';
import { Storage, initStorage } from '../utils/storage';
import { Brand } from '../constants/theme';
import { useAuth } from './_layout';
import { Animations } from '../components/ui/LottieAnimations';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const { session, isLoading } = useAuth();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const btnFade = useRef(new Animated.Value(0)).current;
  const btnSlide = useRef(new Animated.Value(30)).current;
  const ring1 = useRef(new Animated.Value(0.6)).current;
  const ring2 = useRef(new Animated.Value(0.6)).current;

  // Auto-skip: if logged in + onboarding done → go to tabs
  useEffect(() => {
    const check = async () => {
      try {
        await Promise.race([
          initStorage(),
          new Promise(resolve => setTimeout(resolve, 1500)),
        ]);
      } catch {}
      if (isLoading) return;
      if (session && Storage.getBool('onboarding_complete')) {
        router.replace('/(tabs)');
      }
    };
    check();
  }, [session, isLoading]);

  useEffect(() => {
    // Logo entrance
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        tension: 40,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        delay: 200,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 45,
        friction: 9,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Button entrance
    Animated.parallel([
      Animated.timing(btnFade, {
        toValue: 1,
        duration: 600,
        delay: 800,
        useNativeDriver: true,
      }),
      Animated.spring(btnSlide, {
        toValue: 0,
        tension: 50,
        friction: 10,
        delay: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Subtle pulsing rings
    const pulseRing = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: 1,
            duration: 3000,
            delay,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.6,
            duration: 3000,
            useNativeDriver: true,
          }),
        ])
      );
    const anim1 = pulseRing(ring1, 0);
    const anim2 = pulseRing(ring2, 1500);
    anim1.start();
    anim2.start();

    return () => {
      anim1.stop();
      anim2.stop();
    };
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#0B1120', '#111B33', '#0F1A2E']}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle ambient glow */}
      <View style={styles.ambientGlow} />
      <View style={styles.ambientGlow2} />

      {/* Decorative grid dots */}
      <View style={styles.gridOverlay}>
        {Array.from({ length: 35 }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.gridDot,
              {
                left: `${(i % 7) * 16.6 + 2}%`,
                top: `${Math.floor(i / 7) * 20 + 5}%`,
                opacity: ((i * 7 + 3) % 11) / 70 + 0.03,
              } as any,
            ]}
          />
        ))}
      </View>

      {/* Lottie welcome animation behind logo */}
      <View style={styles.ringsContainer}>
        <LottieView
          source={Animations.welcome}
          autoPlay
          loop
          style={{ width: 320, height: 320, opacity: 0.3 }}
        />
        <Animated.View
          style={[styles.ring, styles.ringOuter, { opacity: ring1, transform: [{ scale: ring1.interpolate({ inputRange: [0.6, 1], outputRange: [0.9, 1.15] }) }] }]}
        />
        <Animated.View
          style={[styles.ring, styles.ringInner, { opacity: ring2, transform: [{ scale: ring2.interpolate({ inputRange: [0.6, 1], outputRange: [0.95, 1.1] }) }] }]}
        />
      </View>

      {/* Logo mark */}
      <Animated.View
        style={[
          styles.logoArea,
          { opacity: fadeAnim, transform: [{ scale: logoScale }] },
        ]}
      >
        <LinearGradient
          colors={Brand.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.logoMark}
        >
          <View style={styles.logoInner}>
            <View style={styles.logoPinHead} />
            <View style={styles.logoPinTail} />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Text content */}
      <Animated.View
        style={[
          styles.textBlock,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <Text style={styles.brandName}>TawTaw</Text>
        <View style={styles.taglineRow}>
          <View style={styles.taglineLine} />
          <Text style={styles.tagline}>LIVE SOCIAL RADAR</Text>
          <View style={styles.taglineLine} />
        </View>
        <Text style={styles.description}>
          Discover real-time activities, connect{'\n'}with people nearby, and never miss{'\n'}what's happening in your city.
        </Text>
      </Animated.View>

      {/* Bottom CTA */}
      <Animated.View
        style={[
          styles.ctaBlock,
          { opacity: btnFade, transform: [{ translateY: btnSlide }] },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/onboarding')}
          style={styles.btnShadowWrap}
        >
          <LinearGradient
            colors={Brand.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Get Started</Text>
            <View style={styles.btnArrow}>
              <Text style={styles.btnArrowText}>{'>'}</Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryBtn}
          activeOpacity={0.7}
          onPress={() => router.push('/auth')}
        >
          <Text style={styles.secondaryBtnText}>
            Already have an account?{' '}
            <Text style={styles.signInLink}>Sign in</Text>
          </Text>
        </TouchableOpacity>

        <View style={styles.legalRow}>
          <Text style={styles.legalText}>
            By continuing you agree to our Terms & Privacy Policy
          </Text>
        </View>

        {__DEV__ && (
          <TouchableOpacity
            style={{ alignItems: 'center', paddingTop: 8 }}
            activeOpacity={0.6}
            onPress={() => {
              Storage.setBool('onboarding_complete', true);
              router.replace('/(tabs)');
            }}
          >
            <Text style={{ fontSize: 12, color: '#475569', textDecorationLine: 'underline' }}>
              Skip to App (Dev)
            </Text>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1120',
  },

  // Ambient background glows
  ambientGlow: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: Brand.primary,
    opacity: 0.06,
    top: height * 0.15,
    left: -80,
  },
  ambientGlow2: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: '#7B52AB',
    opacity: 0.05,
    top: height * 0.25,
    right: -60,
  },

  // Grid dots
  gridOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  gridDot: {
    position: 'absolute',
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: '#CBD5E1',
  },

  // Rings
  ringsContainer: {
    position: 'absolute',
    top: height * 0.2,
    alignSelf: 'center',
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 1,
    borderRadius: 999,
  },
  ringOuter: {
    width: 220,
    height: 220,
    borderColor: 'rgba(37, 99, 235, 0.12)',
  },
  ringInner: {
    width: 170,
    height: 170,
    borderColor: 'rgba(124, 58, 237, 0.10)',
  },

  // Logo
  logoArea: {
    alignSelf: 'center',
    marginTop: height * 0.22,
    marginBottom: 32,
    zIndex: 2,
  },
  logoMark: {
    width: 88,
    height: 88,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 16,
  },
  logoInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoPinHead: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    marginBottom: 2,
  },
  logoPinTail: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 14,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFFFFF',
  },

  // Text
  textBlock: {
    alignItems: 'center',
    paddingHorizontal: 40,
    zIndex: 2,
  },
  brandName: {
    fontSize: 52,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -2,
    marginBottom: 14,
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  taglineLine: {
    width: 24,
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.4)',
  },
  tagline: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 3,
  },
  description: {
    fontSize: 16,
    fontWeight: '400',
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 24,
  },

  // CTA
  ctaBlock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 28,
    paddingBottom: Platform.OS === 'ios' ? 50 : 36,
    zIndex: 3,
  },
  btnShadowWrap: {
    shadowColor: Brand.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 58,
    borderRadius: 16,
    gap: 12,
  },
  primaryBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  btnArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnArrowText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  secondaryBtnText: {
    fontSize: 14,
    color: '#64748B',
  },
  signInLink: {
    color: '#60A5FA',
    fontWeight: '600',
  },
  legalRow: {
    alignItems: 'center',
  },
  legalText: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 16,
  },
});

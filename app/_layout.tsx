import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
  PlayfairDisplay_800ExtraBold,
  PlayfairDisplay_900Black,
} from '@expo-google-fonts/playfair-display';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState, createContext, useContext } from 'react';
import { Text, TextInput, LogBox } from 'react-native';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

// Suppress known harmless warnings
LogBox.ignoreLogs([
  'SafeAreaView has been deprecated',
  '[Reanimated] Property',
  '[expo-av]',
]);
import { GestureHandlerRootView } from 'react-native-gesture-handler';
// TODO: Enable in dev build (needs native modules)
// import { KeyboardProvider } from 'react-native-keyboard-controller';
import 'react-native-reanimated';
import { Brand } from '../constants/theme';
import { initStorage } from '../utils/storage';

// Auth context — available to all screens
type AuthContextType = {
  session: Session | null;
  isLoading: boolean;
};
export const AuthContext = createContext<AuthContextType>({ session: null, isLoading: true });
export const useAuth = () => useContext(AuthContext);

// ─── Instant + smooth transitions ───
// simple_push = new screen slides on top, old screen STAYS visible underneath
// No blank gap ever.

SplashScreen.preventAutoHideAsync();

function setDefaultFont() {
  const style = { fontFamily: 'PlusJakartaSans_400Regular' };
  // @ts-ignore
  Text.defaultProps = Text.defaultProps || {};
  // @ts-ignore
  Text.defaultProps.style = style;
  // @ts-ignore
  TextInput.defaultProps = TextInput.defaultProps || {};
  // @ts-ignore
  TextInput.defaultProps.style = style;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    // Body — Plus Jakarta Sans
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
    // Display — Playfair Display (serif, editorial, luxury)
    PlayfairDisplay_400Regular,
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlayfairDisplay_800ExtraBold,
    PlayfairDisplay_900Black,
    // Display — Tanker (bold chunky display)
    'Tanker-Regular': require('../assets/fonts/Tanker-Regular.otf'),
    // Body — Satoshi (modern, clean)
    'Satoshi-Regular': require('../assets/fonts/Satoshi-Regular.otf'),
    'Satoshi-Medium': require('../assets/fonts/Satoshi-Medium.otf'),
    'Satoshi-Bold': require('../assets/fonts/Satoshi-Bold.otf'),
    'Satoshi-Black': require('../assets/fonts/Satoshi-Black.otf'),
  });

  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    initStorage().catch(() => {});

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      setAuthLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    // Force-hide splash after 1.5s no matter what
    const timeout = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      setReady(true);
    }, 1500);

    if (fontsLoaded || fontError) {
      setDefaultFont();
      SplashScreen.hideAsync().catch(() => {});
      setReady(true);
      clearTimeout(timeout);
    }

    return () => clearTimeout(timeout);
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError && !ready) return null;

  return (
    <AuthContext.Provider value={{ session, isLoading: authLoading }}>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#0B0A14' }}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'simple_push',
          animationDuration: 200,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'simple_push', animationDuration: 200 }} />
        <Stack.Screen name="auth" options={{ animation: 'simple_push', animationDuration: 200 }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'simple_push', animationDuration: 200 }} />
        <Stack.Screen name="story-detail" options={{ animation: 'simple_push', animationDuration: 200 }} />
        <Stack.Screen name="card-detail" options={{ presentation: 'modal', animation: 'slide_from_bottom', animationDuration: 250 }} />
        <Stack.Screen name="chat" options={{ animation: 'simple_push', animationDuration: 200 }} />
        <Stack.Screen name="user-profile" options={{ animation: 'simple_push', animationDuration: 200 }} />
        <Stack.Screen name="nearby-map" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', animationDuration: 250 }} />
        <Stack.Screen name="profile" options={{ animation: 'simple_push', animationDuration: 200 }} />
      </Stack>
    </GestureHandlerRootView>
    </AuthContext.Provider>
  );
}

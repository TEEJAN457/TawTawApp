/**
 * TawTaw Soul — The personality engine
 *
 * This is what makes TawTaw feel ALIVE. Not just an app — a companion.
 *
 * 1. TIME-AWARE GREETINGS  — "Good evening, Hatem" with contextual vibes
 * 2. MOOD SYSTEM           — app adapts its energy to time of day
 * 3. EMPTY STATE COPY      — witty, warm, never boring
 * 4. CELEBRATION MOMENTS   — signature reactions to milestones
 * 5. CONTEXTUAL NUDGES     — the right message at the right time
 * 6. HAPTIC CHOREOGRAPHY   — distinct vibration patterns per action
 * 7. STREAK SYSTEM         — daily engagement rituals
 * 8. MICRO-COPY            — every label has personality
 */

import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Storage } from '../utils/storage';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 1. TIME-AWARE GREETINGS — Never generic, always human
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

type TimeOfDay = 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night' | 'latenight';
type DayVibe = 'weekday' | 'friday' | 'saturday' | 'sunday';

function getTimeOfDay(): TimeOfDay {
  const h = new Date().getHours();
  if (h >= 5 && h < 7) return 'dawn';
  if (h >= 7 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 21) return 'evening';
  if (h >= 21 && h < 24) return 'night';
  return 'latenight';
}

function getDayVibe(): DayVibe {
  const day = new Date().getDay();
  if (day === 5) return 'friday';
  if (day === 6) return 'saturday';
  if (day === 0) return 'sunday';
  return 'weekday';
}

const GREETINGS: Record<TimeOfDay, string[]> = {
  dawn: [
    'Early bird! The city is yours',
    'Up before the sun? Respect',
    'Dawn patrol. Let\'s make today count',
  ],
  morning: [
    'Good morning! What\'s the move today?',
    'Rise and shine! Who are you meeting?',
    'Morning! Your city is waking up',
    'New day, new stories nearby',
  ],
  afternoon: [
    'Afternoon! Anything planned?',
    'Midday check-in. What\'s happening nearby?',
    'Perfect time to explore',
    'The afternoon is young',
  ],
  evening: [
    'Good evening! The city comes alive',
    'Evening vibes. What are you up for?',
    'Prime time! See what\'s happening',
    'Golden hour. Who\'s out tonight?',
  ],
  night: [
    'Night owl mode activated',
    'The night is young. What\'s the vibe?',
    'Late plans? Let\'s find something',
    'Still out? Good. The best stories happen now',
  ],
  latenight: [
    'Can\'t sleep? You\'re not alone',
    'Late night crew. Respect',
    'The city sleeps, but not you',
  ],
};

const FRIDAY_GREETINGS = [
  'It\'s Friday! The whole weekend ahead',
  'TGIF! What\'s the plan tonight?',
  'Friday energy. Let\'s go!',
  'Weekend mode: ON',
];

const SATURDAY_GREETINGS = [
  'Saturday! No rules today',
  'Weekend warrior. What\'s the move?',
  'Saturday vibes only',
  'The best day for spontaneous plans',
];

const RETURN_GREETINGS = [
  'Welcome back! Missed you',
  'You\'re back! Let\'s catch up',
  'Hey again! Things happened while you were away',
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 2. MOOD SYSTEM — App energy adapts
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface AppMood {
  energy: 'calm' | 'vibrant' | 'electric' | 'chill';
  tagline: string;
  feedLabel: string;      // what to call the feed section
  createPrompt: string;   // prompt on create screen
  discoverLabel: string;  // discover section header
}

const MOODS: Record<TimeOfDay, AppMood> = {
  dawn: {
    energy: 'calm',
    tagline: 'Early risers unite',
    feedLabel: 'Starting fresh',
    createPrompt: 'Set the tone for today',
    discoverLabel: 'Dawn discoveries',
  },
  morning: {
    energy: 'vibrant',
    tagline: 'Good vibes loading...',
    feedLabel: 'What\'s happening',
    createPrompt: 'Share your morning plans',
    discoverLabel: 'Morning picks',
  },
  afternoon: {
    energy: 'vibrant',
    tagline: 'The day is yours',
    feedLabel: 'Trending now',
    createPrompt: 'What are you up to?',
    discoverLabel: 'Afternoon adventures',
  },
  evening: {
    energy: 'electric',
    tagline: 'The city lights up',
    feedLabel: 'Tonight\'s lineup',
    createPrompt: 'Share your evening plans',
    discoverLabel: 'Tonight\'s picks',
  },
  night: {
    energy: 'electric',
    tagline: 'Night moves',
    feedLabel: 'Happening now',
    createPrompt: 'The night is young',
    discoverLabel: 'Night stories',
  },
  latenight: {
    energy: 'chill',
    tagline: 'Night owls only',
    feedLabel: 'Still going',
    createPrompt: 'Late night plans?',
    discoverLabel: 'After hours',
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 3. EMPTY STATES — Never boring, always on-brand
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface EmptyState {
  title: string;
  subtitle: string;
  actionLabel: string | null;
  lottie: string | null;  // animation key
}

const EMPTY_STATES: Record<string, EmptyState[]> = {
  feed: [
    {
      title: 'Your Radar is quiet... for now',
      subtitle: 'Be the first to light a Signal and set the vibe',
      actionLabel: 'Light a Signal',
      lottie: 'empty',
    },
    {
      title: 'Nothing on the Radar yet',
      subtitle: 'Try expanding your radius or check back in a bit',
      actionLabel: 'Expand Radius',
      lottie: 'empty',
    },
  ],
  discover: [
    {
      title: 'Exploring uncharted territory',
      subtitle: 'No Signals or Drops match your filters. Try a different category!',
      actionLabel: 'Clear Filters',
      lottie: 'empty',
    },
  ],
  requests_incoming: [
    {
      title: 'No Knocks yet',
      subtitle: 'Light a Signal and watch the Knocks roll in',
      actionLabel: 'Light a Signal',
      lottie: 'waiting',
    },
  ],
  requests_sent: [
    {
      title: 'No Knocks sent',
      subtitle: 'Browse the Radar and send your first Knock!',
      actionLabel: 'Explore Radar',
      lottie: 'empty',
    },
  ],
  chats: [
    {
      title: 'No Links yet',
      subtitle: 'Once someone Opens your Knock, you\'ll be Linked here',
      actionLabel: null,
      lottie: 'chat',
    },
  ],
  search: [
    {
      title: 'No results for that one',
      subtitle: 'Try different keywords or browse categories instead',
      actionLabel: null,
      lottie: null,
    },
  ],
  ratings: [
    {
      title: 'No reviews yet',
      subtitle: 'Complete meetups to start building your Karma',
      actionLabel: null,
      lottie: null,
    },
  ],
  activity: [
    {
      title: 'Your journey starts here',
      subtitle: 'Every meetup, every Link — it all shows up here',
      actionLabel: 'Explore Nearby',
      lottie: null,
    },
  ],
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 4. CELEBRATION MOMENTS — Signature TawTaw reactions
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface Celebration {
  type: 'confetti' | 'glow' | 'shake' | 'pulse' | 'fireworks';
  title: string;
  subtitle: string;
  emoji: string;
  duration: number; // ms
  hapticPattern: HapticPattern;
}

type HapticPattern = 'success' | 'celebration' | 'gentle' | 'warning' | 'error' | 'heartbeat';

const CELEBRATIONS: Record<string, Celebration> = {
  first_story: {
    type: 'confetti',
    title: 'Your first Signal!',
    subtitle: 'The neighborhood is watching. Good luck!',
    emoji: '🎉',
    duration: 3000,
    hapticPattern: 'celebration',
  },
  first_request: {
    type: 'glow',
    title: 'Someone Knocked!',
    subtitle: 'Your first Knock. How exciting!',
    emoji: '🙋',
    duration: 2000,
    hapticPattern: 'success',
  },
  first_accept: {
    type: 'confetti',
    title: 'Door Opened!',
    subtitle: 'You\'re now Linked. Say hi!',
    emoji: '🤝',
    duration: 3000,
    hapticPattern: 'celebration',
  },
  first_meetup: {
    type: 'fireworks',
    title: 'First meetup complete!',
    subtitle: 'You\'re officially part of the community',
    emoji: '⭐',
    duration: 4000,
    hapticPattern: 'celebration',
  },
  five_star_rating: {
    type: 'glow',
    title: 'Five stars!',
    subtitle: 'You\'re making a great impression',
    emoji: '🌟',
    duration: 2500,
    hapticPattern: 'success',
  },
  streak_3: {
    type: 'pulse',
    title: '3-day streak!',
    subtitle: 'You\'re on fire. Keep going!',
    emoji: '🔥',
    duration: 2000,
    hapticPattern: 'celebration',
  },
  streak_7: {
    type: 'confetti',
    title: 'Week-long streak!',
    subtitle: 'True TawTaw devotee. Respect.',
    emoji: '💫',
    duration: 3000,
    hapticPattern: 'celebration',
  },
  level_up: {
    type: 'fireworks',
    title: 'Level up!',
    subtitle: 'Your Karma just increased',
    emoji: '🛡️',
    duration: 3500,
    hapticPattern: 'celebration',
  },
  story_trending: {
    type: 'pulse',
    title: 'Your Signal is trending!',
    subtitle: 'People are loving it',
    emoji: '🔥',
    duration: 2000,
    hapticPattern: 'heartbeat',
  },
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 5. HAPTIC CHOREOGRAPHY — Every action has a distinct feel
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

async function playHaptic(pattern: HapticPattern) {
  if (Platform.OS === 'web') return;

  switch (pattern) {
    case 'success':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      break;
    case 'celebration':
      // Triple pulse: light-medium-heavy
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await delay(80);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await delay(80);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      break;
    case 'gentle':
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      break;
    case 'warning':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      break;
    case 'error':
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      break;
    case 'heartbeat':
      // Double tap like a heartbeat
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await delay(120);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      await delay(400);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await delay(120);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      break;
  }
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 6. STREAK SYSTEM — Daily engagement ritual
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

interface StreakData {
  current: number;
  longest: number;
  lastActiveDate: string; // YYYY-MM-DD
  todayActive: boolean;
}

function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// 7. CONTEXTUAL MICRO-COPY — Every label has personality
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const MICRO_COPY = {
  // Pull to refresh
  refreshing: [
    'Scanning your Radar...',
    'Checking for new Signals...',
    'What\'s on the Radar...',
    'Refreshing the vibe...',
  ],

  // Signal/Drop published
  published: [
    'You\'re live! Let\'s see who Knocks',
    'Published! Your neighborhood can see you now',
    'Boom! Your Signal is out there',
    'Live! Sit back and wait for the Knocks',
  ],

  // Knock sent
  requestSent: [
    'Knock sent! Fingers crossed',
    'Done! They\'ll hear your Knock soon',
    'Knock delivered! Now we wait',
    'Knocked! Good luck',
  ],

  // Knock opened (accepted)
  requestAccepted: [
    'Door opened! You\'re Linked',
    'They Opened! Start the conversation',
    'You\'re in! Say hi',
    'Linked! Let\'s go',
  ],

  // Knock passed (declined)
  requestDeclined: [
    'They Passed. Plenty more on the Radar!',
    'Not this time — keep exploring',
    'Passed. The right door is still out there',
  ],

  // Message sent
  messageSent: 'Sent',

  // No internet
  offline: [
    'Looks like you\'re offline',
    'No connection right now',
    'Can\'t reach the server — check your wifi',
  ],

  // Loading
  loading: [
    'Loading...',
    'One moment...',
    'Getting things ready...',
    'Almost there...',
  ],
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// EXPORTED API
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const Soul = {
  // ── Greetings ──
  getGreeting(userName?: string): string {
    const time = getTimeOfDay();
    const dayVibe = getDayVibe();

    let greeting: string;

    // Check for return visit (was away > 24 hours)
    const lastVisit = Storage.getString('last_app_open');
    const now = Date.now();
    if (lastVisit && now - Number(lastVisit) > 24 * 60 * 60 * 1000) {
      greeting = pick(RETURN_GREETINGS);
    } else if (dayVibe === 'friday') {
      greeting = pick(FRIDAY_GREETINGS);
    } else if (dayVibe === 'saturday') {
      greeting = pick(SATURDAY_GREETINGS);
    } else {
      greeting = pick(GREETINGS[time]);
    }

    // Save visit timestamp
    Storage.setString('last_app_open', String(now));

    return userName ? `${greeting}, ${userName}` : greeting;
  },

  // ── Mood ──
  getMood(): AppMood {
    return MOODS[getTimeOfDay()];
  },

  // ── Empty states ──
  getEmptyState(screen: string): EmptyState {
    const states = EMPTY_STATES[screen] || EMPTY_STATES.feed;
    return pick(states);
  },

  // ── Celebrations ──
  getCelebration(event: string): Celebration | null {
    return CELEBRATIONS[event] || null;
  },

  async celebrate(event: string) {
    const celebration = CELEBRATIONS[event];
    if (!celebration) return null;
    await playHaptic(celebration.hapticPattern);
    return celebration;
  },

  // ── Haptics ──
  async haptic(pattern: HapticPattern) {
    await playHaptic(pattern);
  },

  // Action-specific haptics
  async hapticTap() { await playHaptic('gentle'); },
  async hapticSuccess() { await playHaptic('success'); },
  async hapticCelebrate() { await playHaptic('celebration'); },
  async hapticWarning() { await playHaptic('warning'); },
  async hapticError() { await playHaptic('error'); },
  async hapticHeartbeat() { await playHaptic('heartbeat'); },

  // ── Streaks ──
  getStreak(): StreakData {
    const data = Storage.getObject<StreakData>('streak_data');
    const today = getTodayKey();

    if (!data) {
      return { current: 0, longest: 0, lastActiveDate: '', todayActive: false };
    }

    // Check if streak is still valid
    const lastDate = new Date(data.lastActiveDate);
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000));

    if (diffDays > 1) {
      // Streak broken
      return { current: 0, longest: data.longest, lastActiveDate: data.lastActiveDate, todayActive: false };
    }

    return { ...data, todayActive: data.lastActiveDate === today };
  },

  markActive(): { streak: StreakData; isNewStreak: boolean; milestoneReached: number | null } {
    const today = getTodayKey();
    const current = this.getStreak();

    if (current.todayActive) {
      return { streak: current, isNewStreak: false, milestoneReached: null };
    }

    const lastDate = new Date(current.lastActiveDate || '2000-01-01');
    const todayDate = new Date(today);
    const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (24 * 60 * 60 * 1000));

    let newCurrent: number;
    if (diffDays === 1) {
      newCurrent = current.current + 1;
    } else if (diffDays === 0) {
      newCurrent = current.current;
    } else {
      newCurrent = 1; // reset
    }

    const newLongest = Math.max(current.longest, newCurrent);
    const streakData: StreakData = {
      current: newCurrent,
      longest: newLongest,
      lastActiveDate: today,
      todayActive: true,
    };

    Storage.setObject('streak_data', streakData);

    // Check milestones
    const milestones = [3, 7, 14, 30, 60, 100];
    const milestoneReached = milestones.find(m => newCurrent === m) || null;

    return { streak: streakData, isNewStreak: diffDays >= 1, milestoneReached };
  },

  // ── Micro-copy ──
  copy: {
    refreshing: () => pick(MICRO_COPY.refreshing),
    published: () => pick(MICRO_COPY.published),
    requestSent: () => pick(MICRO_COPY.requestSent),
    requestAccepted: () => pick(MICRO_COPY.requestAccepted),
    requestDeclined: () => pick(MICRO_COPY.requestDeclined),
    offline: () => pick(MICRO_COPY.offline),
    loading: () => pick(MICRO_COPY.loading),
  },

  // ── Time context ──
  getTimeOfDay,
  getDayVibe,

  // ── Contextual nudges ──
  getNudge(context: {
    storiesCount: number;
    meetupsCount: number;
    streak: number;
    timeOfDay: TimeOfDay;
  }): string | null {
    const { storiesCount, meetupsCount, streak, timeOfDay } = context;

    // New user nudges
    if (storiesCount === 0 && meetupsCount === 0) {
      return 'Light your first Signal to get started!';
    }

    // Evening encouragement
    if (timeOfDay === 'evening' && storiesCount > 0 && meetupsCount < 3) {
      return 'Evening is prime time. Light a Signal!';
    }

    // Streak encouragement
    if (streak >= 3 && streak < 7) {
      return `${streak}-day streak! Keep it going`;
    }
    if (streak >= 7) {
      return `${streak} days straight! You\'re a legend`;
    }

    // Weekend nudge
    const dayVibe = getDayVibe();
    if (dayVibe === 'friday' && timeOfDay === 'evening') {
      return 'Friday night! Perfect time to light a Signal';
    }
    if (dayVibe === 'saturday') {
      return 'Saturday energy — what\'s your spontaneous plan?';
    }

    return null;
  },
};

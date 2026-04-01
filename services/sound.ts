/**
 * TawTaw Sound Design System
 *
 * Subtle, premium audio feedback on key actions.
 * Like Duolingo, Cash App, and Airbnb — sound makes it feel REAL.
 *
 * Uses expo-av for lightweight audio playback.
 * Sounds are short (< 500ms), low-volume, and contextual.
 *
 * Sound palette:
 *   - Soft chime    → success actions (publish, accept)
 *   - Pop           → lightweight taps (like, react)
 *   - Whoosh        → transitions (swipe, navigate)
 *   - Ding          → notifications (new request, message)
 *   - Celebration   → milestones (first meetup, streak)
 *   - Bubble        → message sent/received
 */

import { Audio } from 'expo-av';
import { Storage } from '../utils/storage';

// ─── Sound enabled state ───
let soundEnabled = true;
let soundsLoaded = false;
const loadedSounds = new Map<string, Audio.Sound>();

// ─── Sound definitions ───
// These use synthesized/generated tones. In production, replace with real .wav files.
// For now we generate sounds programmatically using Audio.Sound.

// Since we can't bundle sound files without assets, we'll use haptics as the
// primary feedback and prepare the sound system for when assets are added.
// Drop .wav files into assets/sounds/ and update the paths below.

const SOUND_FILES: Record<string, any> = {
  // Uncomment and add your sound files:
  // pop: require('../assets/sounds/pop.wav'),
  // chime: require('../assets/sounds/chime.wav'),
  // whoosh: require('../assets/sounds/whoosh.wav'),
  // ding: require('../assets/sounds/ding.wav'),
  // bubble_send: require('../assets/sounds/bubble_send.wav'),
  // bubble_receive: require('../assets/sounds/bubble_receive.wav'),
  // celebrate: require('../assets/sounds/celebrate.wav'),
  // tap: require('../assets/sounds/tap.wav'),
  // swipe: require('../assets/sounds/swipe.wav'),
  // error: require('../assets/sounds/error.wav'),
};

export type SoundName =
  | 'pop'           // like, react, toggle
  | 'chime'         // publish, accept, success
  | 'whoosh'        // swipe, transition
  | 'ding'          // new notification
  | 'bubble_send'   // message sent
  | 'bubble_receive'// message received
  | 'celebrate'     // milestone, streak
  | 'tap'           // button press
  | 'swipe'         // card swipe
  | 'error';        // error action

export const SoundEngine = {
  /**
   * Initialize the sound system. Call on app start.
   */
  async init() {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: false, // respect silent switch
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });

      // Load saved preference
      soundEnabled = Storage.getString('sound_enabled') !== 'false';

      // Pre-load all sounds
      for (const [name, source] of Object.entries(SOUND_FILES)) {
        try {
          const { sound } = await Audio.Sound.createAsync(source, { volume: 0.3 });
          loadedSounds.set(name, sound);
        } catch {
          // Sound file not found — skip
        }
      }

      soundsLoaded = true;
    } catch {
      // Audio not available
    }
  },

  /**
   * Play a sound by name
   */
  async play(name: SoundName) {
    if (!soundEnabled || !soundsLoaded) return;

    const sound = loadedSounds.get(name);
    if (!sound) return;

    try {
      await sound.setPositionAsync(0);
      await sound.playAsync();
    } catch {
      // Playback failed — ignore
    }
  },

  /**
   * Play with custom volume (0-1)
   */
  async playAt(name: SoundName, volume: number) {
    if (!soundEnabled || !soundsLoaded) return;

    const sound = loadedSounds.get(name);
    if (!sound) return;

    try {
      await sound.setVolumeAsync(Math.max(0, Math.min(1, volume)));
      await sound.setPositionAsync(0);
      await sound.playAsync();
    } catch {}
  },

  // ── Convenience methods for common actions ──

  /** Like, react, toggle */
  async pop() { await this.play('pop'); },

  /** Publish story, accept request */
  async chime() { await this.play('chime'); },

  /** Card swipe, navigation */
  async whoosh() { await this.play('whoosh'); },

  /** New notification arrives */
  async ding() { await this.play('ding'); },

  /** Message sent */
  async bubbleSend() { await this.play('bubble_send'); },

  /** Message received */
  async bubbleReceive() { await this.play('bubble_receive'); },

  /** Milestone, streak, level up */
  async celebrate() { await this.play('celebrate'); },

  /** Light button press */
  async tap() { await this.play('tap'); },

  /** Error action */
  async error() { await this.play('error'); },

  // ── Settings ──

  /** Toggle sounds on/off */
  setEnabled(enabled: boolean) {
    soundEnabled = enabled;
    Storage.setString('sound_enabled', String(enabled));
  },

  /** Check if sounds are enabled */
  isEnabled(): boolean {
    return soundEnabled;
  },

  /** Clean up all loaded sounds */
  async dispose() {
    for (const sound of loadedSounds.values()) {
      try { await sound.unloadAsync(); } catch {}
    }
    loadedSounds.clear();
    soundsLoaded = false;
  },
};

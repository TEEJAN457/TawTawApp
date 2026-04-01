import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

let burnt: any = null;
try {
  burnt = require('burnt');
} catch {}

type ToastType = 'success' | 'error' | 'info';

const HAPTIC_MAP = {
  success: Haptics.NotificationFeedbackType.Success,
  error: Haptics.NotificationFeedbackType.Error,
  info: Haptics.NotificationFeedbackType.Warning,
};

export function showToast(title: string, message?: string, type: ToastType = 'success') {
  if (Platform.OS !== 'web') {
    Haptics.notificationAsync(HAPTIC_MAP[type]);
  }

  if (burnt?.toast) {
    burnt.toast({
      title,
      message,
      preset: type === 'info' ? 'none' : type === 'error' ? 'error' : 'done',
      haptic: type,
      duration: 2.5,
    });
  }
}

export function showAlert(title: string, message?: string, type: ToastType = 'success') {
  if (Platform.OS !== 'web') {
    Haptics.notificationAsync(HAPTIC_MAP[type]);
  }

  if (burnt?.alert) {
    burnt.alert({
      title,
      message,
      preset: type === 'error' ? 'error' : 'done',
      duration: 2,
    });
  }
}

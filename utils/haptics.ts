import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

export type HapticKind =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error';

const warned = new Set<string>();

/**
 * Haptics fail silently on emulators/simulators (no vibration motor),
 * when the OS has haptics disabled, or when the native module is missing.
 * Surface that once in dev instead of swallowing it completely.
 */
function warnOnce(message: string, error?: unknown) {
  if (!__DEV__ || warned.has(message)) return;
  warned.add(message);
  console.warn(`[haptics] ${message}`, error ?? '');
}

function notificationType(kind: HapticKind) {
  if (kind === 'warning') return Haptics.NotificationFeedbackType.Warning;
  if (kind === 'error') return Haptics.NotificationFeedbackType.Error;
  return Haptics.NotificationFeedbackType.Success;
}

function impactStyle(kind: HapticKind) {
  switch (kind) {
    case 'medium':
      return Haptics.ImpactFeedbackStyle.Medium;
    case 'heavy':
      return Haptics.ImpactFeedbackStyle.Heavy;
    default:
      return Haptics.ImpactFeedbackStyle.Light;
  }
}

function vibrationPattern(kind: HapticKind): number | number[] {
  switch (kind) {
    case 'success':
      return [0, 35, 70, 35];
    case 'warning':
      return [0, 35, 50, 45];
    case 'error':
      return [0, 45, 60, 45, 60, 45];
    case 'medium':
      return 45;
    case 'heavy':
      return 60;
    case 'selection':
      return 30;
    default:
      // Android drops very short pulses (roughly under 20 ms) on many devices,
      // so keep this well above that threshold.
      return 35;
  }
}

function vibrateFallback(kind: HapticKind) {
  try {
    Vibration.vibrate(vibrationPattern(kind));
    return true;
  } catch (error) {
    warnOnce(
      'Vibration is unavailable on this device (emulators have no vibration motor).',
      error
    );
    return false;
  }
}

/**
 * Android drives the motor through React Native's Vibration API rather than
 * expo-haptics, for two reasons found in expo-haptics 58's native source:
 *
 *  1. `performAndroidHapticsAsync` runs `View.performHapticFeedback`, which is a
 *     silent no-op when the system "Touch feedback" toggle is off or the view
 *     is not focused — and it never throws, so no fallback could run.
 *  2. Even the Vibrator-backed calls ship a very weak waveform:
 *     `impactAsync(Light)` (our default on every button) is a 50 ms pulse at
 *     amplitude 30/255, and `selectionAsync` is the same. On phones with a
 *     weak motor, or ones that expose no amplitude control, that is felt as
 *     nothing at all.
 *
 * `Vibration.vibrate` plays at the device's default amplitude and needs only
 * the VIBRATE permission declared in app.json, so it is the reliable path.
 */
function triggerAndroid(kind: HapticKind) {
  vibrateFallback(kind);
}

async function triggerIos(kind: HapticKind) {
  try {
    if (kind === 'success' || kind === 'warning' || kind === 'error') {
      await Haptics.notificationAsync(notificationType(kind));
      return;
    }
    if (kind === 'selection') {
      await Haptics.selectionAsync();
      return;
    }
    await Haptics.impactAsync(impactStyle(kind));
  } catch (error) {
    warnOnce(
      'iOS haptics are unavailable. The Taptic Engine stays off in Low Power Mode, when System Haptics is disabled, while the camera/dictation is active, and on iPads.',
      error
    );
  }
}

async function triggerWeb(kind: HapticKind) {
  try {
    // expo-haptics uses navigator.vibrate and, on iOS Safari, a native switch trick.
    if (kind === 'success' || kind === 'warning' || kind === 'error') {
      await Haptics.notificationAsync(notificationType(kind));
      return;
    }
    if (kind === 'selection') {
      await Haptics.selectionAsync();
      return;
    }
    await Haptics.impactAsync(impactStyle(kind));
  } catch (error) {
    warnOnce(
      'Web haptics need a touch device with the Vibration API (most desktop browsers cannot vibrate).',
      error
    );
  }
}

/**
 * Fire haptic feedback. Never throws and never returns a rejected promise,
 * so it is safe to call straight from a press handler.
 */
export function triggerHaptic(kind: HapticKind = 'light') {
  if (Platform.OS === 'android') {
    void triggerAndroid(kind);
    return;
  }
  if (Platform.OS === 'ios') {
    void triggerIos(kind);
    return;
  }
  void triggerWeb(kind);
}

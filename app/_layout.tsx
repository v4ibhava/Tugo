import {
  DarkTheme,
  DefaultTheme,
  type Href,
  Stack,
  ThemeProvider,
  useRootNavigationState,
  useRouter,
  useSegments,
} from 'expo-router';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import { useHabits } from '../store/habits';
import { useUpdateStore } from '../store/updates';
import { triggerHaptic } from '../utils/haptics';
import {
  ACTION_SLIPPED,
  ACTION_STILL_GOING,
  setupNotifications,
  syncDailyReminder,
} from '../utils/notifications';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });
  const loadHabits = useHabits((s) => s.load);
  const initialized = useHabits((s) => s.initialized);

  useEffect(() => {
    loadHabits();
    setupNotifications().catch(() => {});
  }, [loadHabits]);

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded && initialized) {
      SplashScreen.hideAsync();
    }
  }, [loaded, initialized]);

  if (!loaded || !initialized) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const profile = useHabits((s) => s.profile);
  const habits = useHabits((s) => s.habits);
  const doneToday = useHabits((s) => s.doneToday);
  const toggle = useHabits((s) => s.toggle);
  const resetQuitStreak = useHabits((s) => s.resetQuitStreak);
  const checkForUpdate = useUpdateStore((s) => s.checkForUpdate);

  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  useEffect(() => {
    if (!rootNavigationState?.key || !profile) return;
    const inOnboarding = segments[0] === 'onboarding';
    if (!profile.onboarding_completed && !inOnboarding) {
      router.replace('/onboarding');
    } else if (profile.onboarding_completed && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [rootNavigationState?.key, profile, segments, router]);

  // Sync scheduled daily reminder & auto-check for OTA updates on startup + foreground
  useEffect(() => {
    if (!profile?.onboarding_completed) return;
    syncDailyReminder(profile, habits).catch(() => {});
    checkForUpdate({ notify: true }).catch(() => {});

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkForUpdate({ notify: true }).catch(() => {});
      }
    });
    return () => appStateSub.remove();
  }, [profile?.onboarding_completed, profile?.reminder_enabled, profile?.reminder_time, profile?.discreet_notifications]);

  // Handle interactive notification buttons ("Still Going", "Slipped", or OTA update tap)
  useEffect(() => {
    const handleResponse = (response: Notifications.NotificationResponse) => {
      const action = response.actionIdentifier;
      const data = response.notification.request.content.data as
        | { type?: string; habitId?: number | null }
        | undefined;

      Notifications.dismissNotificationAsync(
        response.notification.request.identifier
      ).catch(() => {});

      if (data?.type === 'ota_update') {
        router.push('/about' as Href);
        return;
      }

      const state = useHabits.getState();
      const targetId = data?.habitId ?? state.habits[0]?.id;
      if (!targetId) return;

      if (action === ACTION_STILL_GOING) {
        if (!state.doneToday.includes(targetId)) {
          state.toggle(targetId);
        }
        triggerHaptic('success');
      } else if (action === ACTION_SLIPPED) {
        const targetHabit = state.habits.find((h) => h.id === targetId);
        if (targetHabit?.type === 'quit') {
          state.resetQuitStreak(targetId);
        }
        router.push({ pathname: '/habit/[id]', params: { id: String(targetId) } });
      }
    };

    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    const last = Notifications.getLastNotificationResponse();
    if (last) {
      handleResponse(last);
      Notifications.clearLastNotificationResponse();
    }

    return () => sub.remove();
  }, [router]);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="habit/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="about" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </ThemeProvider>
  );
}

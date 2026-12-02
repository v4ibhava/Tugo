import { router } from 'expo-router';
import { StyleSheet, Switch, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { OnboardingShell } from '../../components/OnboardingShell';
import { CHALLENGE_OPTIONS } from '../../constants/habitPresets';
import { useHabits } from '../../store/habits';
import { useOnboarding } from '../../store/onboarding';
import { syncDailyReminder } from '../../utils/notifications';
import { triggerHaptic } from '../../utils/haptics';

const REMINDER_TIMES = ['08:00', '13:00', '20:00', '22:00'];

export default function PlanNotificationsScreen() {
  const {
    name,
    goalFocus,
    challenge,
    selectedHabits,
    reminderEnabled,
    reminderTime,
    discreetNotifications,
    setReminderEnabled,
    setReminderTime,
    setDiscreetNotifications,
    reset,
  } = useOnboarding();

  const completeOnboarding = useHabits((s) => s.completeOnboarding);
  const challengeObj = CHALLENGE_OPTIONS.find((c) => c.id === challenge);
  const displayName = name.trim() || 'Friend';

  const handleFinish = () => {
    completeOnboarding({
      name,
      goalFocus,
      challenge,
      habits: selectedHabits,
      reminderEnabled,
      reminderTime,
      discreetNotifications,
    });
    const state = useHabits.getState();
    if (state.profile) {
      syncDailyReminder(state.profile, state.habits).catch(() => {});
    }
    reset();
    router.replace('/(tabs)');
  };

  return (
    <OnboardingShell
      step={6}
      totalSteps={6}
      title="Create Habit Plan"
      subtitle={`Personalized for ${displayName} · ${selectedHabits.length} habit${
        selectedHabits.length === 1 ? '' : 's'
      } ready`}
      primaryLabel="Begin Your Habit"
      primaryHaptic="success"
      onPrimary={handleFinish}
    >
      <Animated.View
        entering={FadeInDown.delay(100).duration(300).springify()}
        style={styles.checklist}
      >
        <View style={styles.stepPill}>
          <View style={styles.stepIcon}>
            <Text style={styles.stepIconText}>✓</Text>
          </View>
          <View style={styles.stepBody}>
            <Text style={styles.stepTitle}>Selected Habits</Text>
            <Text style={styles.stepMeta}>
              {selectedHabits.map((h) => h.name).join(', ')}
            </Text>
          </View>
        </View>

        {challengeObj ? (
          <View style={styles.stepPill}>
            <View style={styles.stepIcon}>
              <Text style={styles.stepIconText}>★</Text>
            </View>
            <View style={styles.stepBody}>
              <Text style={styles.stepTitle}>Focus: {challengeObj.label}</Text>
              <Text style={styles.stepMeta}>{challengeObj.hint}</Text>
            </View>
          </View>
        ) : null}
      </Animated.View>

      <Animated.View
        entering={FadeInDown.delay(180).duration(320).springify()}
        style={styles.notifCard}
      >
        <View style={styles.switchRow}>
          <View style={styles.switchTextCol}>
            <Text style={styles.notifTitle}>Daily check-in reminder</Text>
            <Text style={styles.notifSub}>Stay consistent with a daily nudge</Text>
          </View>
          <Switch
            value={reminderEnabled}
            onValueChange={(val) => {
              triggerHaptic('light');
              setReminderEnabled(val);
            }}
            trackColor={{ false: '#334155', true: '#A3E635' }}
            thumbColor="#FFFFFF"
          />
        </View>

        {reminderEnabled ? (
          <>
            <Text style={styles.timeLabel}>Preferred time</Text>
            <View style={styles.timeRow}>
              {REMINDER_TIMES.map((t) => {
                const active = reminderTime === t;
                return (
                  <HapticPressable
                    key={t}
                    onPress={() => {
                      setReminderTime(t);
                    }}
                    style={[styles.timePill, active && styles.timePillActive]}
                  >
                    <Text style={[styles.timeText, active && styles.timeTextActive]}>
                      {t}
                    </Text>
                  </HapticPressable>
                );
              })}
            </View>

            <View style={[styles.switchRow, styles.discreetRow]}>
              <View style={styles.switchTextCol}>
                <Text style={styles.notifTitle}>Discreet notifications</Text>
                <Text style={styles.notifSub}>
                  Hide habit names on your lock screen
                </Text>
              </View>
              <Switch
                value={discreetNotifications}
                onValueChange={(val) => {
                  triggerHaptic('light');
                  setDiscreetNotifications(val);
                }}
                trackColor={{ false: '#334155', true: '#A3E635' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </>
        ) : null}
      </Animated.View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  checklist: {
    gap: 12,
    marginBottom: 16,
  },
  stepPill: {
    ...brutalCard(BRUTAL.yellow),
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  stepIcon: {
    width: 34,
    height: 34,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    backgroundColor: BRUTAL.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconText: {
    color: BRUTAL.ink,
    fontWeight: '900',
    fontSize: 14,
  },
  stepBody: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  stepMeta: {
    fontSize: 13,
    fontWeight: '600',
    color: BRUTAL.muted,
    marginTop: 2,
  },
  notifCard: {
    ...brutalCard(BRUTAL.surface),
    padding: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: BRUTAL.ink,
  },
  notifSub: {
    fontSize: 13,
    color: BRUTAL.subtle,
    marginTop: 2,
  },
  timeLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginTop: 16,
    marginBottom: 8,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  timePill: {
    ...brutalPill(BRUTAL.surfaceAlt),
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  timePillActive: {
    ...brutalPill(BRUTAL.lime),
  },
  timeText: {
    fontSize: 13,
    fontWeight: '800',
    color: BRUTAL.ink,
  },
  timeTextActive: {
    color: BRUTAL.ink,
  },
  discreetRow: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: BRUTAL.ink,
  },
});

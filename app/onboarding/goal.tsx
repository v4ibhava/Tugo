import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard } from '../../constants/brutalism';
import { OnboardingShell } from '../../components/OnboardingShell';
import type { GoalFocus } from '../../db/database';
import { useOnboarding } from '../../store/onboarding';

const GOAL_OPTIONS: { value: GoalFocus; title: string; desc: string; badge: string }[] = [
  {
    value: 'build',
    title: 'Build good habits',
    desc: 'Reading, workouts, meditation, hydration, and daily routines.',
    badge: 'Grow',
  },
  {
    value: 'quit',
    title: 'Quit bad habits',
    desc: 'Break free from NoFap / porn, smoking, social media, or late nights.',
    badge: 'Reset',
  },
  {
    value: 'both',
    title: 'Both',
    desc: 'Replace bad habits with positive routines at the same time.',
    badge: 'Balanced',
  },
];

export default function GoalScreen() {
  const { name, goalFocus, setGoalFocus } = useOnboarding();
  const greeting = name.trim() ? `Hey ${name.trim()}, what` : 'What';

  const handleSelect = (value: GoalFocus) => {
    setGoalFocus(value);
  };

  return (
    <OnboardingShell
      step={2}
      totalSteps={6}
      title={`${greeting} do you want to achieve?`}
      subtitle="We will tailor your habit list and daily plan around your focus."
      primaryLabel="Continue"
      onPrimary={() => router.push('/onboarding/challenge')}
    >
      <View style={styles.list}>
        {GOAL_OPTIONS.map((opt) => {
          const active = goalFocus === opt.value;
          return (
            <HapticPressable
              key={opt.value}
              onPress={() => handleSelect(opt.value)}
              style={[styles.card, active && styles.cardActive]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.cardTitle, active && styles.cardTitleActive]}>
                  {opt.title}
                </Text>
                <View style={[styles.badge, active && styles.badgeActive]}>
                  <Text style={[styles.badgeText, active && styles.badgeTextActive]}>
                    {opt.badge}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardDesc}>{opt.desc}</Text>
            </HapticPressable>
          );
        })}
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 14,
  },
  card: {
    ...brutalCard(BRUTAL.surface),
    padding: 18,
  },
  cardActive: {
    ...brutalCard(BRUTAL.lime),
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  cardTitleActive: {
    color: BRUTAL.ink,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    backgroundColor: BRUTAL.surfaceAlt,
  },
  badgeActive: {
    backgroundColor: BRUTAL.ink,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  badgeTextActive: {
    color: BRUTAL.yellow,
  },
  cardDesc: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: BRUTAL.muted,
  },
});

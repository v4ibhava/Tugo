import { router } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { OnboardingShell } from '../../components/OnboardingShell';
import { useOnboarding } from '../../store/onboarding';

const MILESTONES = ['7 day goal', '30 day goal', '90 day goal'];
const START_DAYS_OPTIONS = [
  { label: 'Day 0 (Today)', value: 0 },
  { label: '3 days clean', value: 3 },
  { label: '7 days clean', value: 7 },
];

export default function TargetsScreen() {
  const { selectedHabits, updateHabitDraft } = useOnboarding();

  return (
    <OnboardingShell
      step={5}
      totalSteps={6}
      title="Set your targets"
      subtitle="Keep targets realistic—small wins every day beat burnout."
      primaryLabel="See my plan"
      onPrimary={() => router.push('/onboarding/plan')}
    >
      <View style={styles.list}>
        {selectedHabits.map((habit) => {
          const isQuit = habit.type === 'quit';

          return (
            <View key={habit.key} style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={[styles.dot, { backgroundColor: habit.color }]} />
                <Text style={styles.habitName}>{habit.name}</Text>
                <View style={styles.typeTag}>
                  <Text style={styles.typeTagText}>
                    {isQuit ? 'Quit' : 'Build'}
                  </Text>
                </View>
              </View>

              <Text style={styles.fieldLabel}>Milestone</Text>
              <View style={styles.pillRow}>
                {MILESTONES.map((preset) => {
                  const active = habit.targetLabel === preset;
                  return (
                    <HapticPressable
                      key={preset}
                      onPress={() => updateHabitDraft(habit.key, { targetLabel: preset })}
                      style={[styles.pill, active && styles.pillActive]}
                    >
                      <Text style={[styles.pillText, active && styles.pillTextActive]}>
                        {preset}
                      </Text>
                    </HapticPressable>
                  );
                })}
              </View>

              {!isQuit ? (
                <>
                  <Text style={styles.fieldLabel}>Frequency</Text>
                  <View style={styles.pillRow}>
                    {['daily', 'weekdays'].map((freq) => {
                      const active = habit.frequency === freq;
                      return (
                        <HapticPressable
                          key={freq}
                          onPress={() => updateHabitDraft(habit.key, { frequency: freq })}
                          style={[styles.pill, active && styles.pillActive]}
                        >
                          <Text style={[styles.pillText, active && styles.pillTextActive]}>
                            {freq === 'daily' ? 'Every day' : 'Weekdays'}
                          </Text>
                        </HapticPressable>
                      );
                    })}
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.fieldLabel}>Starting point</Text>
                  <View style={styles.pillRow}>
                    {START_DAYS_OPTIONS.map((opt) => {
                      const active = habit.startDaysAgo === opt.value;
                      return (
                        <HapticPressable
                          key={opt.value}
                          onPress={() =>
                            updateHabitDraft(habit.key, { startDaysAgo: opt.value })
                          }
                          style={[styles.pill, active && styles.pillActive]}
                        >
                          <Text style={[styles.pillText, active && styles.pillTextActive]}>
                            {opt.label}
                          </Text>
                        </HapticPressable>
                      );
                    })}
                  </View>

                  <Text style={styles.fieldLabel}>Your "Why" (shown during urges)</Text>
                  <TextInput
                    style={styles.whyInput}
                    placeholder="e.g. More energy, clearer mind, self-respect"
                    placeholderTextColor="#94A3B8"
                    value={habit.motivation}
                    onChangeText={(text) =>
                      updateHabitDraft(habit.key, { motivation: text })
                    }
                  />
                </>
              )}
            </View>
          );
        })}
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 16,
  },
  card: {
    ...brutalCard(BRUTAL.surface),
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 2,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    marginRight: 8,
  },
  habitName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  typeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    backgroundColor: BRUTAL.yellow,
  },
  typeTagText: {
    fontSize: 11,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pill: {
    ...brutalPill(BRUTAL.surfaceAlt),
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillActive: {
    ...brutalPill(BRUTAL.lime),
  },
  pillText: {
    fontSize: 13,
    fontWeight: '800',
    color: BRUTAL.ink,
  },
  pillTextActive: {
    color: BRUTAL.ink,
  },
  whyInput: {
    backgroundColor: BRUTAL.surface,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
    color: BRUTAL.ink,
  },
});

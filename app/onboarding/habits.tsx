import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { OnboardingShell } from '../../components/OnboardingShell';
import { BAD_HABIT_PRESETS, GOOD_HABIT_PRESETS } from '../../constants/habitPresets';
import type { HabitType } from '../../db/database';
import { useOnboarding, type OnboardingHabitDraft } from '../../store/onboarding';

export default function SelectHabitsScreen() {
  const { goalFocus, selectedHabits, toggleHabit, addCustomHabit } = useOnboarding();
  const [customName, setCustomName] = useState('');
  const [customType, setCustomType] = useState<HabitType>(
    goalFocus === 'quit' ? 'quit' : 'build'
  );

  const showGood = goalFocus === 'build' || goalFocus === 'both';
  const showBad = goalFocus === 'quit' || goalFocus === 'both';

  const isSelected = (key: string) => selectedHabits.some((h) => h.key === key);

  const handleToggle = (preset: OnboardingHabitDraft) => {
    toggleHabit(preset);
  };

  const handleAddCustom = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    addCustomHabit(trimmed, customType);
    setCustomName('');
  };

  const customDrafts = selectedHabits.filter((h) => h.key.startsWith('custom-'));

  return (
    <OnboardingShell
      step={4}
      totalSteps={6}
      title="Select your habits"
      subtitle="Pick 1–3 habits to start strong. You can always add more later."
      primaryLabel={
        selectedHabits.length > 0
          ? `Continue (${selectedHabits.length} selected)`
          : 'Select at least 1 habit'
      }
      primaryDisabled={selectedHabits.length === 0}
      onPrimary={() => router.push('/onboarding/targets')}
    >
      {selectedHabits.length > 3 ? (
        <View style={styles.tipBanner}>
          <Text style={styles.tipText}>
            Starting with 1–3 habits gives you the highest chance of sticking with them.
          </Text>
        </View>
      ) : null}

      {showGood ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Good habits to build</Text>
          <View style={styles.chipGrid}>
            {GOOD_HABIT_PRESETS.map((item) => {
              const active = isSelected(item.key);
              return (
                <HapticPressable
                  key={item.key}
                  onPress={() => handleToggle(item)}
                  style={[styles.chip, active && styles.chipActiveBuild]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.name}
                  </Text>
                </HapticPressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {showBad ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bad habits to quit</Text>
          <View style={styles.chipGrid}>
            {BAD_HABIT_PRESETS.map((item) => {
              const active = isSelected(item.key);
              return (
                <HapticPressable
                  key={item.key}
                  onPress={() => handleToggle(item)}
                  style={[styles.chip, active && styles.chipActiveQuit]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.name}
                  </Text>
                </HapticPressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {customDrafts.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your custom habits</Text>
          <View style={styles.chipGrid}>
            {customDrafts.map((item) => (
              <HapticPressable
                key={item.key}
                onPress={() => handleToggle(item)}
                style={[
                  styles.chip,
                  item.type === 'build' ? styles.chipActiveBuild : styles.chipActiveQuit,
                ]}
              >
                <Text style={[styles.chipText, styles.chipTextActive]}>
                  {item.name} ({item.type}) ✕
                </Text>
              </HapticPressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.customBox}>
        <Text style={styles.sectionTitle}>Add a custom habit</Text>
        {goalFocus === 'both' ? (
          <View style={styles.typeToggleRow}>
            {(['build', 'quit'] as HabitType[]).map((t) => (
              <HapticPressable
                key={t}
                onPress={() => setCustomType(t)}
                style={[styles.typePill, customType === t && styles.typePillActive]}
              >
                <Text
                  style={[styles.typePillText, customType === t && styles.typePillTextActive]}
                >
                  {t === 'build' ? 'Build' : 'Quit'}
                </Text>
              </HapticPressable>
            ))}
          </View>
        ) : null}

        <View style={styles.customRow}>
          <TextInput
            style={styles.customInput}
            placeholder={
              customType === 'build' ? 'e.g. Journal 5 mins' : 'e.g. No sugar'
            }
            placeholderTextColor="#94A3B8"
            value={customName}
            onChangeText={setCustomName}
            onSubmitEditing={handleAddCustom}
          />
          <HapticPressable onPress={handleAddCustom} style={styles.addBtn}>
            <Text style={styles.addBtnText}>Add</Text>
          </HapticPressable>
        </View>
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  tipBanner: {
    ...brutalPill(BRUTAL.yellow),
    padding: 12,
    marginBottom: 18,
  },
  tipText: {
    fontSize: 13,
    color: BRUTAL.ink,
    fontWeight: '700',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: BRUTAL.ink,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    ...brutalPill(BRUTAL.surface),
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  chipActiveBuild: {
    ...brutalPill(BRUTAL.lime),
  },
  chipActiveQuit: {
    ...brutalPill(BRUTAL.purple),
  },
  chipText: {
    fontSize: 14,
    fontWeight: '800',
    color: BRUTAL.ink,
  },
  chipTextActive: {
    color: BRUTAL.ink,
  },
  customBox: {
    ...brutalCard(BRUTAL.surfaceAlt),
    marginTop: 4,
    padding: 16,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  typePill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    backgroundColor: BRUTAL.surface,
  },
  typePillActive: {
    backgroundColor: BRUTAL.yellow,
  },
  typePillText: {
    fontSize: 13,
    fontWeight: '800',
    color: BRUTAL.ink,
  },
  typePillTextActive: {
    color: BRUTAL.ink,
  },
  customRow: {
    flexDirection: 'row',
    gap: 8,
  },
  customInput: {
    flex: 1,
    backgroundColor: BRUTAL.surface,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '600',
    color: BRUTAL.ink,
  },
  addBtn: {
    ...brutalPill(BRUTAL.yellow),
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  addBtnText: {
    color: BRUTAL.ink,
    fontWeight: '900',
    fontSize: 14,
    textTransform: 'uppercase',
  },
});

import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard } from '../../constants/brutalism';
import { OnboardingShell } from '../../components/OnboardingShell';
import { CHALLENGE_OPTIONS } from '../../constants/habitPresets';
import { useOnboarding } from '../../store/onboarding';

export default function ChallengeScreen() {
  const { challenge, setChallenge } = useOnboarding();

  const handleSelect = (id: string) => {
    setChallenge(id);
  };

  return (
    <OnboardingShell
      step={3}
      totalSteps={6}
      title="What's your biggest challenge?"
      subtitle="Knowing what gets in your way helps us shape your daily plan."
      onSkip={() => {
        setChallenge('');
        router.push('/onboarding/habits');
      }}
      primaryLabel="Continue"
      onPrimary={() => router.push('/onboarding/habits')}
    >
      <View style={styles.list}>
        {CHALLENGE_OPTIONS.map((item) => {
          const active = challenge === item.id;
          return (
            <HapticPressable
              key={item.id}
              onPress={() => handleSelect(item.id)}
              style={[styles.card, active && styles.cardActive]}
            >
              <Text style={styles.title}>{item.label}</Text>
              <Text style={styles.hint}>{item.hint}</Text>
            </HapticPressable>
          );
        })}
      </View>
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
  },
  card: {
    ...brutalCard(BRUTAL.surface),
    padding: 16,
  },
  cardActive: {
    ...brutalCard(BRUTAL.blue),
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: BRUTAL.ink,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  hint: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: BRUTAL.muted,
  },
});

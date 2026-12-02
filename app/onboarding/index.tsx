import { router } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { OnboardingShell } from '../../components/OnboardingShell';
import { useOnboarding } from '../../store/onboarding';

export default function WelcomeNameScreen() {
  const { name, setName } = useOnboarding();

  const handleNext = () => {
    router.push('/onboarding/goal');
  };

  const handleSkip = () => {
    setName('');
    router.push('/onboarding/goal');
  };

  return (
    <OnboardingShell
      step={1}
      totalSteps={6}
      canBack={false}
      title="Welcome to Tugo"
      subtitle="Build good habits, break bad ones, and stay consistent every day — all stored privately on your device."
      onSkip={handleSkip}
      primaryLabel="Continue"
      onPrimary={handleNext}
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>What Tugo helps you do</Text>
        <Text style={styles.bullet}>• Track daily positive habits with simple check-ins</Text>
        <Text style={styles.bullet}>• Count clean streaks & stay strong against urges</Text>
        <Text style={styles.bullet}>• Keep your data 100% offline and private</Text>
      </View>

      <Text style={styles.inputLabel}>What should we call you? (Optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your name"
        placeholderTextColor={BRUTAL.subtle}
        value={name}
        onChangeText={setName}
        returnKeyType="done"
        onSubmitEditing={handleNext}
        autoCapitalize="words"
      />
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  card: {
    ...brutalCard(BRUTAL.yellow),
    padding: 18,
    marginBottom: 28,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: BRUTAL.ink,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  bullet: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    color: BRUTAL.ink,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: BRUTAL.ink,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  input: {
    ...brutalPill(BRUTAL.surface),
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '700',
    color: BRUTAL.ink,
  },
});

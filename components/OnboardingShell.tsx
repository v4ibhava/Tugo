import { router } from 'expo-router';
import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HapticPressable } from './HapticPressable';
import { BRUTAL, brutalCard } from '../constants/brutalism';
import { type HapticKind, triggerHaptic } from '../utils/haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type OnboardingShellProps = {
  step: number;
  totalSteps: number;
  title: string;
  subtitle?: string;
  canBack?: boolean;
  onSkip?: () => void;
  primaryLabel: string;
  primaryDisabled?: boolean;
  primaryHaptic?: HapticKind;
  onPrimary: () => void;
  children: React.ReactNode;
};

export function OnboardingShell({
  step,
  totalSteps,
  title,
  subtitle,
  canBack = true,
  onSkip,
  primaryLabel,
  primaryDisabled = false,
  primaryHaptic = 'medium',
  onPrimary,
  children,
}: OnboardingShellProps) {
  const progress = Math.min(1, Math.max(0, step / totalSteps));
  const btnScale = useSharedValue(1);
  const btnOpacity = useSharedValue(1);

  const btnAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
    opacity: btnOpacity.value,
  }));

  const handlePressIn = () => {
    if (primaryDisabled) return;
    btnScale.value = withSpring(0.96, { damping: 16, stiffness: 320 });
    btnOpacity.value = withSpring(0.88, { damping: 16, stiffness: 320 });
  };

  const handlePressOut = () => {
    btnScale.value = withSpring(1, { damping: 14, stiffness: 260 });
    btnOpacity.value = withSpring(1, { damping: 14, stiffness: 260 });
  };

  const handlePrimaryPress = () => {
    if (primaryDisabled) return;
    triggerHaptic(primaryHaptic);
    onPrimary();
  };

  const handleBack = () => {
    router.back();
  };

  const handleSkip = () => {
    onSkip?.();
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <View style={styles.navRow}>
            {canBack ? (
              <HapticPressable onPress={handleBack} hitSlop={12} style={styles.navBtn}>
                <Text style={styles.navText}>‹ Back</Text>
              </HapticPressable>
            ) : (
              <View style={styles.navBtn} />
            )}

            <Text style={styles.stepLabel}>
              Step {step} of {totalSteps}
            </Text>

            {onSkip ? (
              <HapticPressable onPress={handleSkip} hitSlop={12} style={styles.navBtn}>
                <Text style={styles.skipText}>Skip</Text>
              </HapticPressable>
            ) : (
              <View style={styles.navBtn} />
            )}
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(280).springify()}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(90).duration(320).springify()}
            style={styles.body}
          >
            {children}
          </Animated.View>
        </ScrollView>

        <View style={styles.footer}>
          <AnimatedPressable
            onPress={handlePrimaryPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={primaryDisabled}
            style={[
              styles.primaryBtn,
              primaryDisabled && styles.primaryBtnDisabled,
              btnAnimStyle,
            ]}
          >
            <Text
              style={[
                styles.primaryBtnText,
                primaryDisabled && styles.primaryBtnTextDisabled,
              ]}
            >
              {primaryLabel}
            </Text>
          </AnimatedPressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: BRUTAL.bg,
  },
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  navBtn: {
    minWidth: 56,
  },
  navText: {
    fontSize: 15,
    fontWeight: '800',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: BRUTAL.ink,
    backgroundColor: BRUTAL.yellow,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    textTransform: 'uppercase',
  },
  skipText: {
    fontSize: 14,
    fontWeight: '800',
    color: BRUTAL.ink,
    textAlign: 'right',
    textDecorationLine: 'underline',
    textTransform: 'uppercase',
  },
  progressTrack: {
    height: 12,
    backgroundColor: BRUTAL.surface,
    borderWidth: 2.5,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: BRUTAL.lime,
    borderRightWidth: 2,
    borderRightColor: BRUTAL.ink,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  title: {
    fontSize: 30,
    fontWeight: '900',
    color: BRUTAL.ink,
    letterSpacing: -0.6,
    textTransform: 'uppercase',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: BRUTAL.muted,
    fontWeight: '500',
    marginTop: 8,
  },
  body: {
    marginTop: 24,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 2.5,
    borderTopColor: BRUTAL.ink,
    backgroundColor: BRUTAL.bg,
  },
  primaryBtn: {
    ...brutalCard(BRUTAL.yellow),
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryBtnDisabled: {
    backgroundColor: '#E4E4E7',
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
  },
  primaryBtnText: {
    color: BRUTAL.ink,
    fontSize: 16,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  primaryBtnTextDisabled: {
    color: '#71717A',
  },
});

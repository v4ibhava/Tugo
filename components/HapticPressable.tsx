import React from 'react';
import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { triggerHaptic, type HapticKind } from '../utils/haptics';

export type HapticPressableProps = PressableProps & {
  /**
   * Haptic fired on touch-down. Defaults to a light tap so every button in the
   * app gives feedback without callers having to remember. Pass `false` to opt out.
   */
  haptic?: HapticKind | false;
};

/**
 * Pressable with built-in haptics and a visible pressed state. The opacity
 * change also makes button wiring verifiable on emulators without a vibrator.
 */
export function HapticPressable({
  haptic = 'light',
  onPressIn,
  style,
  ...rest
}: HapticPressableProps) {
  return (
    <Pressable
      {...rest}
      onPressIn={(event) => {
        if (haptic) triggerHaptic(haptic);
        onPressIn?.(event);
      }}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        state.pressed && styles.pressed,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.65,
  },
});

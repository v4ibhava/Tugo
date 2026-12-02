import type { ViewStyle } from 'react-native';

export const BRUTAL = {
  bg: '#FFFDF5', // Warm paper cream
  surface: '#FFFFFF',
  surfaceAlt: '#F4F1EA',
  ink: '#000000',
  muted: '#27272A',
  subtle: '#52525B',
  yellow: '#FFE600',
  lime: '#A3E635',
  blue: '#38BDF8',
  purple: '#C084FC',
  green: '#22C55E',
  red: '#FF4D4D',
  amber: '#F59E0B',
};

/**
 * Renders a crisp Neo-Brutalist 3D hard-offset border on both Android and iOS
 * (unlike Android `elevation`, which produces a soft grey blur).
 */
export const brutalCard = (bg = BRUTAL.surface): ViewStyle => ({
  backgroundColor: bg,
  borderTopWidth: 2.5,
  borderLeftWidth: 2.5,
  borderRightWidth: 5,
  borderBottomWidth: 5,
  borderColor: BRUTAL.ink,
  borderRadius: 6,
});

export const brutalPill = (bg = BRUTAL.surface): ViewStyle => ({
  backgroundColor: bg,
  borderTopWidth: 2,
  borderLeftWidth: 2,
  borderRightWidth: 4,
  borderBottomWidth: 4,
  borderColor: BRUTAL.ink,
  borderRadius: 4,
});

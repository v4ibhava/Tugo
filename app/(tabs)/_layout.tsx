import { Redirect, Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BRUTAL } from '../../constants/brutalism';
import { useHabits } from '../../store/habits';
import { triggerHaptic } from '../../utils/haptics';

export default function TabLayout() {
  const initialized = useHabits((s) => s.initialized);
  const profile = useHabits((s) => s.profile);
  const insets = useSafeAreaInsets();

  if (initialized && profile && !profile.onboarding_completed) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: BRUTAL.ink,
        tabBarInactiveTintColor: '#71717A',
        tabBarStyle: {
          backgroundColor: BRUTAL.yellow,
          borderTopColor: BRUTAL.ink,
          borderTopWidth: 3,
          height: 58 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 6,
          elevation: 0,
        },
        tabBarItemStyle: {
          overflow: 'hidden',
          borderRadius: 4,
        },
        tabBarButton: ({ style, children, onPress, onLongPress, accessibilityLabel, accessibilityState }) => (
          <Pressable
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityLabel={accessibilityLabel}
            accessibilityState={accessibilityState}
            android_ripple={{ color: 'rgba(0, 0, 0, 0.1)', borderless: false }}
            style={({ pressed }) => [style, pressed && { opacity: 0.7 }]}
          >
            {children}
          </Pressable>
        ),
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '900',
          textTransform: 'uppercase',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        listeners={{ tabPress: () => triggerHaptic('light') }}
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'house.fill',
                android: 'home',
                web: 'home',
              }}
              tintColor={color}
              size={22}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        listeners={{ tabPress: () => triggerHaptic('light') }}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{
                ios: 'person.fill',
                android: 'person',
                web: 'person',
              }}
              tintColor={color}
              size={22}
            />
          ),
        }}
      />
    </Tabs>
  );
}

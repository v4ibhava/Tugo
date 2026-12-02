import { type Href, router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { useHabits } from '../../store/habits';
import { useUpdateStore } from '../../store/updates';
import { sendTestCheckInNotification } from '../../utils/notifications';

export default function ProfileScreen() {
  const { profile, habits, updateProfile } = useHabits();
  const availableUpdate = useUpdateStore((s) => s.availableUpdate);
  const [nameInput, setNameInput] = useState(profile?.name ?? '');

  useEffect(() => {
    setNameInput(profile?.name ?? '');
  }, [profile?.name]);

  const handleSaveName = () => {
    updateProfile({ name: nameInput.trim() });
    Alert.alert('Saved', 'Your name has been updated.');
  };

  const handleRerunOnboarding = () => {
    updateProfile({ onboarding_completed: 0 });
    router.replace('/onboarding');
  };

  const handleTestReminder = async () => {
    if (!profile) return;
    await sendTestCheckInNotification(profile, habits);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Profile & Settings</Text>
        <Text style={styles.subtitle}>{habits.length} active habits</Text>

        {/* Name */}
        <View style={styles.card}>
          <Text style={styles.label}>Your name</Text>
          <View style={styles.row}>
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor="#64748B"
              value={nameInput}
              onChangeText={setNameInput}
            />
            <Pressable style={styles.saveBtn} onPress={handleSaveName}>
              <Text style={styles.saveBtnText}>Save</Text>
            </Pressable>
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.card}>
          <Text style={styles.label}>Reminders & Check-in</Text>

          <View style={styles.switchRow}>
            <View style={styles.switchTextCol}>
              <Text style={styles.rowTitle}>Daily reminder</Text>
              <Text style={styles.sub}>
                {profile?.reminder_time
                  ? `Scheduled at ${profile.reminder_time} with quote & Still Going button`
                  : 'Get a daily motivational check-in'}
              </Text>
            </View>
            <Switch
              value={Boolean(profile?.reminder_enabled)}
              onValueChange={(val) =>
                updateProfile({
                  reminder_enabled: val ? 1 : 0,
                  reminder_time: profile?.reminder_time || '09:00',
                })
              }
              trackColor={{ false: '#334155', true: '#A3E635' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={[styles.switchRow, styles.dividerTop]}>
            <View style={styles.switchTextCol}>
              <Text style={styles.rowTitle}>Discreet notifications</Text>
              <Text style={styles.sub}>
                Hide habit names on lock screen notifications
              </Text>
            </View>
            <Switch
              value={Boolean(profile?.discreet_notifications)}
              onValueChange={(val) =>
                updateProfile({ discreet_notifications: val ? 1 : 0 })
              }
              trackColor={{ false: '#334155', true: '#A3E635' }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Pressable style={styles.testNotifBtn} onPress={handleTestReminder}>
            <Text style={styles.testNotifText}>Send Test Check-in Notification</Text>
          </Pressable>
        </View>

        {/* Link to Dedicated About & Updates Page */}
        <Pressable style={styles.aboutRow} onPress={() => router.push('/about' as Href)}>
          <View style={styles.aboutLeft}>
            <Text style={styles.aboutTitle}>About Tugo & Updates</Text>
            <Text style={styles.sub}>
              Story, current & available versions, changelog
            </Text>
          </View>
          {availableUpdate ? (
            <View style={styles.updateDotPill}>
              <Text style={styles.updateDotText}>Update</Text>
            </View>
          ) : null}
          <Text style={styles.chevron}>›</Text>
        </Pressable>

        <Pressable style={styles.rerunBtn} onPress={handleRerunOnboarding}>
          <Text style={styles.rerunBtnText}>Re-run Onboarding</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRUTAL.bg },
  scroll: { flex: 1 },
  container: { paddingTop: 12, paddingHorizontal: 20, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  subtitle: { fontSize: 13, fontWeight: '700', color: BRUTAL.subtle, marginTop: 4, marginBottom: 20, textTransform: 'uppercase' },
  card: {
    ...brutalCard(BRUTAL.surface),
    padding: 16,
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  rowTitle: { fontSize: 14, fontWeight: '800', color: BRUTAL.ink, marginBottom: 2 },
  sub: { fontSize: 12, color: BRUTAL.subtle, fontWeight: '500', lineHeight: 17 },
  row: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: BRUTAL.bg,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 44,
    fontWeight: '700',
    color: BRUTAL.ink,
  },
  saveBtn: {
    ...brutalPill(BRUTAL.lime),
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  saveBtnText: { color: BRUTAL.ink, fontWeight: '900', textTransform: 'uppercase' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  dividerTop: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 2,
    borderTopColor: BRUTAL.ink,
  },
  switchTextCol: { flex: 1 },
  testNotifBtn: {
    ...brutalPill(BRUTAL.blue),
    marginTop: 14,
    paddingVertical: 11,
    alignItems: 'center',
  },
  testNotifText: { color: BRUTAL.ink, fontSize: 13, fontWeight: '900', textTransform: 'uppercase' },
  aboutRow: {
    ...brutalCard(BRUTAL.yellow),
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginBottom: 14,
    gap: 10,
  },
  aboutLeft: { flex: 1 },
  aboutTitle: { fontSize: 15, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase', marginBottom: 2 },
  updateDotPill: {
    backgroundColor: BRUTAL.ink,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  updateDotText: { fontSize: 11, fontWeight: '900', color: BRUTAL.lime, textTransform: 'uppercase' },
  chevron: { fontSize: 22, color: BRUTAL.ink, fontWeight: '900' },
  rerunBtn: {
    ...brutalPill(BRUTAL.surfaceAlt),
    marginTop: 4,
    paddingVertical: 15,
    alignItems: 'center',
  },
  rerunBtnText: { fontSize: 14, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
});

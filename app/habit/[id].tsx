import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isAfter,
  isValid,
  parseISO,
  startOfMonth,
  subDays,
  subMonths,
} from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { getCompletionDates, getRelapseDates } from '../../db/database';
import { useHabits } from '../../store/habits';
import { getEffectiveStartDate, getHabitProgress } from '../../utils/habitProgress';

type DetailTab = 'calendar' | 'statistics' | 'edit';
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const habitId = Number(id);
  const { habits, toggleForDate, update, remove, resetQuitStreak } = useHabits();
  const habit = habits.find((h) => h.id === habitId);

  const [activeTab, setActiveTab] = useState<DetailTab>('calendar');
  const [monthDate, setMonthDate] = useState(() => startOfMonth(new Date()));
  const [completedDates, setCompletedDates] = useState<string[]>([]);
  const [relapseDates, setRelapseDates] = useState<string[]>([]);
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [customDateInput, setCustomDateInput] = useState('');

  // Edit state
  const [editName, setEditName] = useState(habit?.name ?? '');
  const [editTarget, setEditTarget] = useState(habit?.target_label ?? '');
  const [editMotivation, setEditMotivation] = useState(habit?.motivation ?? '');

  const refreshDates = useCallback(() => {
    if (!Number.isNaN(habitId)) {
      setCompletedDates(getCompletionDates(habitId));
      setRelapseDates(getRelapseDates(habitId));
    }
  }, [habitId]);

  useEffect(() => {
    refreshDates();
  }, [refreshDates]);

  useEffect(() => {
    if (habit) {
      setEditName(habit.name);
      setEditTarget(habit.target_label ?? '');
      setEditMotivation(habit.motivation ?? '');
      setCustomDateInput(getEffectiveStartDate(habit.start_date, habit.created_at));
    }
  }, [habit]);

  const completedSet = useMemo(() => new Set(completedDates), [completedDates]);
  const relapseSet = useMemo(() => new Set(relapseDates), [relapseDates]);
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  // Shared with the home screen, so both screens always name the same day.
  const progress = useMemo(
    () => (habit ? getHabitProgress(habit, completedDates) : null),
    [habit, completedDates]
  );

  const journeyDay = progress?.journeyDay ?? 1;
  const effectiveStartStr = progress?.startDate ?? todayStr;
  const formattedStartDate = progress?.formattedStartDate ?? todayStr;
  const streaks = progress?.streaks ?? { current: 0, best: 0 };

  const calendarCells = useMemo(() => {
    const start = startOfMonth(monthDate);
    const end = endOfMonth(monthDate);
    const leadingBlanks = getDay(start);
    const days = eachDayOfInterval({ start, end });
    return [
      ...Array.from({ length: leadingBlanks }).map(() => null),
      ...days,
    ];
  }, [monthDate]);

  if (!habit) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerEmpty}>
          <Text style={styles.emptyText}>Habit not found</Text>
          <HapticPressable onPress={() => router.back()} style={styles.backFallbackBtn}>
            <Text style={styles.backFallbackText}>Go Back</Text>
          </HapticPressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleDayPress = (day: Date) => {
    if (isAfter(day, new Date())) return;
    const dateKey = format(day, 'yyyy-MM-dd');
    toggleForDate(habit.id, dateKey);
    refreshDates();
  };

  const applyStartDate = (newDateStr: string) => {
    const parsed = parseISO(newDateStr.trim());
    if (!isValid(parsed) || isAfter(parsed, new Date())) {
      Alert.alert(
        'Invalid date',
        'Please enter a valid date up to today in YYYY-MM-DD format.'
      );
      return;
    }
    update(habit.id, { start_date: format(parsed, 'yyyy-MM-dd') });
    setDateModalVisible(false);
  };

  const handleSaveEdit = () => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    update(habit.id, {
      name: trimmed,
      target_label: editTarget.trim() || null,
      motivation: editMotivation.trim() || null,
    });
    setActiveTab('calendar');
  };

  const handleDelete = () => {
    Alert.alert('Delete habit', `Delete "${habit.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          remove(habit.id);
          router.back();
        },
      },
    ]);
  };

  const handleResetQuit = () => {
    Alert.alert(
      'Reset streak?',
      `Reset your clean streak for "${habit.name}" back to Day 0?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => resetQuitStreak(habit.id),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <HapticPressable onPress={() => router.back()} style={styles.circleBtn}>
          <Text style={styles.circleBtnText}>‹</Text>
        </HapticPressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {habit.name}
        </Text>
        <View style={styles.circleBtn}>
          <Text style={styles.bellIcon}>{habit.reminder_time ? '🔔' : '🔕'}</Text>
        </View>
      </View>

      {/* Sub-tabs */}
      <View style={styles.tabBar}>
        {(['calendar', 'statistics', 'edit'] as DetailTab[]).map((tab) => {
          const active = activeTab === tab;
          return (
            <HapticPressable
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tabItem, active && styles.tabItemActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </HapticPressable>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'calendar' ? (
          <>
            {/* Top Whole-Day Counter Circle */}
            <View style={styles.counterCard}>
              <View
                style={[
                  styles.counterRingOuter,
                  { borderColor: habit.color || '#A3E635' },
                ]}
              >
                <View style={styles.counterRingInner}>
                  <Text style={styles.counterNumber}>{journeyDay}</Text>
                  <Text style={styles.counterUnit}>
                    {journeyDay === 1 ? 'DAY' : 'DAYS'}
                  </Text>
                  <Text style={styles.counterSub}>
                    {habit.type === 'quit' ? 'Clean' : 'Running'}
                  </Text>
                </View>
              </View>

              <HapticPressable
                onPress={() => {
                  setCustomDateInput(effectiveStartStr);
                  setDateModalVisible(true);
                }}
                style={styles.sincePill}
              >
                <Text style={styles.sinceText}>
                  Started {formattedStartDate} · Edit
                </Text>
              </HapticPressable>
            </View>

            {/* Streak Calendar */}
            <View style={styles.glassCard}>
              <View style={styles.monthHeader}>
                <HapticPressable
                  onPress={() => setMonthDate((m) => subMonths(m, 1))}
                  style={styles.monthNavBtn}
                >
                  <Text style={styles.monthNavText}>‹</Text>
                </HapticPressable>
                <View style={styles.monthTitleWrap}>
                  <Text style={styles.monthName}>
                    {format(monthDate, 'MMMM')}
                  </Text>
                  <Text style={styles.yearText}>{format(monthDate, 'yyyy')}</Text>
                </View>
                <HapticPressable
                  onPress={() => setMonthDate((m) => addMonths(m, 1))}
                  style={styles.monthNavBtn}
                >
                  <Text style={styles.monthNavText}>›</Text>
                </HapticPressable>
              </View>

              <View style={styles.weekRow}>
                {WEEKDAYS.map((d) => (
                  <Text key={d} style={styles.weekLabel}>
                    {d}
                  </Text>
                ))}
              </View>

              <View style={styles.grid}>
                {calendarCells.map((day, idx) => {
                  if (!day) {
                    return <View key={`blank-${idx}`} style={styles.dayCellWrap} />;
                  }
                  const dateKey = format(day, 'yyyy-MM-dd');
                  const isDone = completedSet.has(dateKey);
                  const isRelapsed = relapseSet.has(dateKey);
                  const isFuture = isAfter(day, new Date());
                  const isToday = dateKey === todayStr;
                  const isMissed = !isDone && !isRelapsed && !isFuture && !isToday;

                  return (
                    <View key={dateKey} style={styles.dayCellWrap}>
                      <HapticPressable
                        onPress={() => handleDayPress(day)}
                        disabled={isFuture}
                        style={[
                          styles.dayCell,
                          isDone && styles.dayDone,
                          isRelapsed && styles.dayRelapsed,
                          isMissed && styles.dayMissed,
                          isToday && !isDone && !isRelapsed && styles.dayToday,
                          isFuture && styles.dayFuture,
                        ]}
                      >
                        <Text
                          style={[
                            styles.dayText,
                            isDone && styles.dayTextDone,
                            isRelapsed && styles.dayTextRelapsed,
                            isFuture && styles.dayTextFuture,
                          ]}
                        >
                          {format(day, 'dd')}
                        </Text>
                      </HapticPressable>
                    </View>
                  );
                })}
              </View>
            </View>

            <View style={styles.glassCard}>
              <Text style={styles.streakTitle}>Streak</Text>
              <View style={styles.streakBox}>
                <View style={styles.streakCol}>
                  <Text style={styles.streakValue}>
                    {streaks.current} {streaks.current === 1 ? 'Day' : 'Days'}
                  </Text>
                  <Text style={styles.streakLabel}>Current</Text>
                </View>
                <View style={styles.streakDivider} />
                <View style={styles.streakCol}>
                  <Text style={styles.streakValue}>
                    {streaks.best} {streaks.best === 1 ? 'Day' : 'Days'}
                  </Text>
                  <Text style={styles.streakLabel}>Best</Text>
                </View>
              </View>
            </View>
          </>
        ) : null}

        {activeTab === 'statistics' ? (
          <View style={styles.glassCard}>
            <Text style={styles.sectionHeading}>Overview</Text>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Day of journey</Text>
              <Text style={styles.statValue}>{journeyDay}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Total check-ins</Text>
              <Text style={styles.statValue}>{completedDates.length}</Text>
            </View>
            <View style={styles.statRow}>
              <Text style={styles.statLabel}>Target</Text>
              <Text style={styles.statValue}>
                {habit.target_label || 'Daily'}
              </Text>
            </View>
            {habit.motivation ? (
              <View style={styles.whyBox}>
                <Text style={styles.whyTitle}>Your "Why"</Text>
                <Text style={styles.whyBody}>{habit.motivation}</Text>
              </View>
            ) : null}
            {habit.type === 'quit' ? (
              <HapticPressable
                haptic="warning"
                style={styles.resetQuitBtn}
                onPress={handleResetQuit}
              >
                <Text style={styles.resetQuitText}>I slipped · Reset streak</Text>
              </HapticPressable>
            ) : null}
          </View>
        ) : null}

        {activeTab === 'edit' ? (
          <View style={styles.glassCard}>
            <Text style={styles.fieldLabel}>Habit name</Text>
            <TextInput
              style={styles.input}
              value={editName}
              onChangeText={setEditName}
              placeholderTextColor="#64748B"
            />

            <Text style={styles.fieldLabel}>Target / Goal</Text>
            <TextInput
              style={styles.input}
              value={editTarget}
              onChangeText={setEditTarget}
              placeholder="e.g. 20 mins or 30 day goal"
              placeholderTextColor="#64748B"
            />

            <Text style={styles.fieldLabel}>Your "Why" (optional)</Text>
            <TextInput
              style={styles.input}
              value={editMotivation}
              onChangeText={setEditMotivation}
              placeholder="Why does this matter to you?"
              placeholderTextColor="#64748B"
            />

            <HapticPressable
              haptic="success"
              style={styles.saveBtn}
              onPress={handleSaveEdit}
            >
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </HapticPressable>

            <HapticPressable
              haptic="warning"
              style={styles.deleteBtn}
              onPress={handleDelete}
            >
              <Text style={styles.deleteBtnText}>Delete Habit</Text>
            </HapticPressable>
          </View>
        ) : null}
      </ScrollView>

      {/* Custom Start Date Modal */}
      <Modal
        visible={dateModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDateModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Set Start Date</Text>
            <Text style={styles.modalSub}>
              Choose when this routine started to count your days.
            </Text>

            <View style={styles.presetRow}>
              {[
                { label: 'Today', days: 0 },
                { label: 'Yesterday', days: 1 },
                { label: '7d ago', days: 7 },
                { label: '30d ago', days: 30 },
              ].map((p) => (
                <HapticPressable
                  key={p.label}
                  onPress={() =>
                    applyStartDate(format(subDays(new Date(), p.days), 'yyyy-MM-dd'))
                  }
                  style={styles.presetPill}
                >
                  <Text style={styles.presetText}>{p.label}</Text>
                </HapticPressable>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Or enter date (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={customDateInput}
              onChangeText={setCustomDateInput}
              placeholder="2026-12-01"
              placeholderTextColor="#64748B"
            />

            <View style={styles.modalActions}>
              <HapticPressable
                style={styles.cancelBtn}
                onPress={() => setDateModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </HapticPressable>
              <HapticPressable
                style={styles.modalSaveBtn}
                onPress={() => applyStartDate(customDateInput)}
              >
                <Text style={styles.modalSaveText}>Apply</Text>
              </HapticPressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BRUTAL.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  circleBtn: {
    ...brutalPill(BRUTAL.yellow),
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtnText: { fontSize: 24, fontWeight: '900', color: BRUTAL.ink, marginTop: -2 },
  bellIcon: { fontSize: 16 },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginHorizontal: 10,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 3,
    borderBottomColor: BRUTAL.ink,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 4,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: BRUTAL.ink, backgroundColor: BRUTAL.yellow },
  tabText: { fontSize: 13, fontWeight: '800', color: BRUTAL.subtle, textTransform: 'uppercase' },
  tabTextActive: { color: BRUTAL.ink, fontWeight: '900' },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 36, gap: 16 },
  counterCard: {
    ...brutalCard(BRUTAL.surface),
    alignItems: 'center',
    paddingVertical: 18,
  },
  counterRingOuter: {
    width: 164,
    height: 164,
    borderRadius: 82,
    borderWidth: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRUTAL.yellow,
  },
  counterRingInner: { alignItems: 'center', justifyContent: 'center' },
  counterNumber: { fontSize: 42, fontWeight: '900', color: BRUTAL.ink, lineHeight: 46 },
  counterUnit: {
    fontSize: 12,
    fontWeight: '900',
    color: BRUTAL.ink,
    letterSpacing: 1.4,
    marginTop: 2,
  },
  counterSub: { fontSize: 12, fontWeight: '700', color: BRUTAL.muted, marginTop: 2 },
  sincePill: {
    ...brutalPill(BRUTAL.surfaceAlt),
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  sinceText: { fontSize: 12, fontWeight: '800', color: BRUTAL.ink },
  glassCard: {
    ...brutalCard(BRUTAL.surface),
    padding: 18,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  monthNavBtn: {
    ...brutalPill(BRUTAL.yellow),
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthNavText: { fontSize: 20, fontWeight: '900', color: BRUTAL.ink, marginTop: -2 },
  monthTitleWrap: { alignItems: 'center' },
  monthName: { fontSize: 16, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  yearText: { fontSize: 12, fontWeight: '700', color: BRUTAL.subtle, marginTop: 2 },
  weekRow: { flexDirection: 'row', marginBottom: 8 },
  weekLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCellWrap: { width: '14.28%', padding: 3 },
  dayCell: {
    aspectRatio: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRUTAL.surfaceAlt,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
  },
  dayDone: { backgroundColor: BRUTAL.lime, borderColor: BRUTAL.ink },
  dayRelapsed: { backgroundColor: BRUTAL.red, borderColor: BRUTAL.ink },
  dayTextRelapsed: { color: BRUTAL.ink },
  dayMissed: { backgroundColor: '#FDE68A', borderColor: BRUTAL.ink },
  dayToday: { backgroundColor: BRUTAL.blue, borderColor: BRUTAL.ink, borderWidth: 2.5 },
  dayFuture: { backgroundColor: '#F4F4F5', borderColor: '#D4D4D8' },
  dayText: { fontSize: 13, fontWeight: '900', color: BRUTAL.ink },
  dayTextDone: { color: BRUTAL.ink },
  dayTextFuture: { color: '#A1A1AA' },
  streakTitle: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginBottom: 14,
  },
  streakBox: {
    flexDirection: 'row',
    borderRadius: 4,
    borderWidth: 2.5,
    borderColor: BRUTAL.ink,
    backgroundColor: BRUTAL.yellow,
    paddingVertical: 16,
  },
  streakCol: { flex: 1, alignItems: 'center' },
  streakDivider: { width: 2.5, backgroundColor: BRUTAL.ink },
  streakValue: { fontSize: 20, fontWeight: '900', color: BRUTAL.ink },
  streakLabel: { fontSize: 12, fontWeight: '800', color: BRUTAL.ink, textTransform: 'uppercase', marginTop: 4 },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 2,
    borderTopColor: BRUTAL.ink,
  },
  statLabel: { fontSize: 14, fontWeight: '700', color: BRUTAL.subtle },
  statValue: { fontSize: 14, fontWeight: '900', color: BRUTAL.ink },
  whyBox: {
    ...brutalPill(BRUTAL.purple),
    marginTop: 14,
    padding: 14,
  },
  whyTitle: { fontSize: 12, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase', marginBottom: 4 },
  whyBody: { fontSize: 14, fontWeight: '600', color: BRUTAL.ink, lineHeight: 20 },
  resetQuitBtn: {
    ...brutalPill(BRUTAL.red),
    marginTop: 16,
    paddingVertical: 13,
    alignItems: 'center',
  },
  resetQuitText: { color: BRUTAL.ink, fontWeight: '900', fontSize: 14, textTransform: 'uppercase' },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    backgroundColor: BRUTAL.bg,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '700',
    color: BRUTAL.ink,
  },
  saveBtn: {
    ...brutalPill(BRUTAL.lime),
    marginTop: 20,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveBtnText: { color: BRUTAL.ink, fontWeight: '900', fontSize: 15, textTransform: 'uppercase' },
  deleteBtn: {
    ...brutalPill(BRUTAL.red),
    marginTop: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  deleteBtnText: { color: BRUTAL.ink, fontWeight: '900', fontSize: 15, textTransform: 'uppercase' },
  centerEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { color: BRUTAL.ink, fontWeight: '800', fontSize: 16 },
  backFallbackBtn: {
    ...brutalPill(BRUTAL.yellow),
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  backFallbackText: { color: BRUTAL.ink, fontWeight: '900', textTransform: 'uppercase' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    ...brutalCard(BRUTAL.bg),
    padding: 20,
  },
  modalTitle: { fontSize: 19, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  modalSub: { fontSize: 13, fontWeight: '600', color: BRUTAL.muted, marginTop: 4, marginBottom: 14 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  presetPill: {
    ...brutalPill(BRUTAL.surface),
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  presetText: { fontSize: 13, fontWeight: '800', color: BRUTAL.ink },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  cancelBtn: {
    ...brutalPill(BRUTAL.surfaceAlt),
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: { color: BRUTAL.ink, fontWeight: '800', textTransform: 'uppercase' },
  modalSaveBtn: {
    ...brutalPill(BRUTAL.lime),
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  modalSaveText: { color: BRUTAL.ink, fontWeight: '900', textTransform: 'uppercase' },
});

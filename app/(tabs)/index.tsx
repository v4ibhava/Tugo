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
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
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
import Svg, { Circle } from 'react-native-svg';
import { HapticPressable } from '../../components/HapticPressable';
import { BRUTAL, brutalCard, brutalPill } from '../../constants/brutalism';
import { getCompletionDates, getRelapseDates, type HabitType } from '../../db/database';
import { useHabits } from '../../store/habits';
import { getDayCycleProgress, getHabitProgress } from '../../utils/habitProgress';
import { triggerHaptic } from '../../utils/haptics';
import {
  MAX_REMINDER_MINUTES,
  MIN_REMINDER_MINUTES,
  REMINDER_PRESETS,
  cancelIntervalReminder,
  formatInterval,
  scheduleIntervalReminder,
} from '../../utils/notifications';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const RING_SIZE = 168;
const RING_CENTER = RING_SIZE / 2;

/** Outer ring: today. Full circle once the habit is checked in for today. */
const OUTER_STROKE = 10;
const OUTER_RADIUS = (RING_SIZE - OUTER_STROKE) / 2;
const OUTER_CIRCUMFERENCE = 2 * Math.PI * OUTER_RADIUS;

/** Inner ring: the journey milestone. One full lap = the habit's day milestone (e.g. 7, 14, 30 days). */
const INNER_STROKE = 6;
const INNER_RADIUS = OUTER_RADIUS - OUTER_STROKE / 2 - 8 - INNER_STROKE / 2;
const INNER_CIRCUMFERENCE = 2 * Math.PI * INNER_RADIUS;

export default function HomeScreen() {
  const {
    habits,
    doneToday,
    profile,
    initialized,
    load,
    add,
    checkInDay,
    toggleForDate,
    update,
    resetQuitStreak,
    updateProfile,
  } = useHabits();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [monthDate, setMonthDate] = useState(() => startOfMonth(new Date()));
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);


  // Add habit modal
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<HabitType>('build');

  // Start date modal
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [customDateInput, setCustomDateInput] = useState('');

  // Reminder modal
  const [reminderModalVisible, setReminderModalVisible] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('90');

  // Urge & relapse modals (quit habits)
  const [urgeModalVisible, setUrgeModalVisible] = useState(false);
  const [urgeSeconds, setUrgeSeconds] = useState(60);
  const [relapseModalVisible, setRelapseModalVisible] = useState(false);
  const [selectedTrigger, setSelectedTrigger] = useState<string | null>(null);

  useEffect(() => {
    if (!urgeModalVisible) return;
    setUrgeSeconds(60);
    const id = setInterval(() => {
      setUrgeSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [urgeModalVisible]);

  useEffect(() => {
    if (!initialized) {
      load();
    }
  }, [initialized, load]);

  useEffect(() => {
    if (habits.length > 0 && (!selectedId || !habits.some((h) => h.id === selectedId))) {
      setSelectedId(habits[0].id);
    }
  }, [habits, selectedId]);

  const activeHabit = habits.find((h) => h.id === selectedId) ?? habits[0] ?? null;

  const todayStr = format(new Date(), 'yyyy-MM-dd');

  // Read completions during render instead of in an effect, so switching
  // habits never shows the previous habit's rings for a frame. The store hands
  // out a fresh `doneToday` array on every toggle, which is what makes a
  // calendar edit recompute this.
  const summary = useMemo(() => {
    if (!activeHabit) return null;
    const dates = getCompletionDates(activeHabit.id);
    const relapses = getRelapseDates(activeHabit.id);
    return {
      dates,
      relapses,
      // The same calculation the habit detail screen uses, so the two
      // counters can never disagree about which day it is.
      progress: getHabitProgress(activeHabit, dates),
      doneToday: doneToday.includes(activeHabit.id),
    };
  }, [activeHabit, doneToday, habits]);

  const completedSet = new Set(summary?.dates ?? []);
  const relapseSet = new Set(summary?.relapses ?? []);
  const progress = summary?.progress ?? null;

  // Counted from the day the journey started, so the first day reads "Day 1"
  // instead of "Day 0", and the ring fills towards the habit's own milestone.
  const accentColor = activeHabit?.color || '#A3E635';
  const journeyDay = progress?.journeyDay ?? 1;
  const goalProgress = progress?.progress ?? 0;
  const goalLeft = progress?.left ?? 0;
  const streaks = progress?.streaks ?? { current: 0, best: 0 };
  const effectiveStartStr = progress?.startDate ?? todayStr;
  const formattedStartDate = progress?.formattedStartDate ?? todayStr;
  const dayCycle = useMemo(
    () => (activeHabit ? getDayCycleProgress(activeHabit, now) : null),
    [activeHabit, now]
  );
  const todayProgress = dayCycle?.dayProgress ?? 0;
  const canCheckIn = dayCycle?.canCheckIn ?? false;

  const activeIndex = activeHabit
    ? habits.findIndex((h) => h.id === activeHabit.id)
    : -1;

  const cycleHabit = (delta: number) => {
    if (habits.length < 2 || activeIndex < 0) return;
    const nextIndex = (activeIndex + delta + habits.length) % habits.length;
    setSelectedId(habits[nextIndex].id);
  };

  const reminderMinutes = profile?.reminder_interval_minutes ?? null;
  const reminderOn = Boolean(profile?.reminder_enabled) && reminderMinutes !== null;
  const reminderIsPreset =
    reminderMinutes !== null && REMINDER_PRESETS.includes(reminderMinutes);

  const applyReminder = async (minutes: number) => {
    if (!activeHabit) return;
    const result = await scheduleIntervalReminder(minutes, {
      habitName: activeHabit.name,
      discreet: Boolean(profile?.discreet_notifications),
    });
    if (!result.ok) {
      Alert.alert(
        'Reminders unavailable',
        result.reason === 'denied'
          ? 'Allow notifications for tugo in your phone settings, then try again.'
          : 'This device cannot schedule notifications.'
      );
      return;
    }
    updateProfile({ reminder_enabled: 1, reminder_interval_minutes: minutes });
    triggerHaptic('success');
  };

  const stopReminder = async () => {
    await cancelIntervalReminder();
    updateProfile({ reminder_enabled: 0, reminder_interval_minutes: null });
    triggerHaptic('light');
  };

  const applyCustomReminder = () => {
    const minutes = Number(customMinutes.trim());
    if (
      !Number.isFinite(minutes) ||
      minutes < MIN_REMINDER_MINUTES ||
      minutes > MAX_REMINDER_MINUTES
    ) {
      Alert.alert(
        'Invalid time',
        `Enter between ${MIN_REMINDER_MINUTES} and ${MAX_REMINDER_MINUTES} minutes.`
      );
      return;
    }
    setReminderModalVisible(false);
    void applyReminder(Math.round(minutes));
  };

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

  const onAddHabit = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    add(trimmed, newType, newType === 'build' ? '#22C55E' : '#6366F1');
    setNewName('');
    setAddModalVisible(false);
  };

  const handleDayPress = (day: Date) => {
    if (!activeHabit || isAfter(day, new Date())) return;
    toggleForDate(activeHabit.id, format(day, 'yyyy-MM-dd'));
  };

  const applyStartDate = (newDateStr: string) => {
    if (!activeHabit) return;
    const parsed = parseISO(newDateStr.trim());
    if (!isValid(parsed) || isAfter(parsed, new Date())) {
      Alert.alert(
        'Invalid date',
        'Please enter a valid date up to today in YYYY-MM-DD format.'
      );
      return;
    }
    const currentNow = new Date();
    const matchedCycle = new Date(parsed);
    matchedCycle.setHours(
      currentNow.getHours(),
      currentNow.getMinutes(),
      currentNow.getSeconds(),
      0
    );
    update(activeHabit.id, {
      start_date: format(parsed, 'yyyy-MM-dd'),
      cycle_start_at: matchedCycle.toISOString(),
    });
    setDateModalVisible(false);
  };

  const greeting = profile?.name ? `Hi, ${profile.name}` : 'Tugo';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.dateLabel}>{format(new Date(), 'EEEE, MMM d')}</Text>
            <Text style={styles.title}>{greeting}</Text>
          </View>
          <HapticPressable style={styles.addHeaderBtn} onPress={() => setAddModalVisible(true)}>
            <Text style={styles.addHeaderText}>+ Add</Text>
          </HapticPressable>
        </View>

        {!activeHabit ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No habits yet</Text>
            <Text style={styles.emptySub}>
              Tap "+ Add" above to create your first habit.
            </Text>
          </View>
        ) : (
          <>
            {/* Journey counter ring: fills continuously from the start date */}
            <View style={styles.counterCard}>
              {/* Compact switcher: every habit stays reachable without the
                  scrolling strip we removed from the top of the screen. */}
              <View style={styles.habitSwitcher}>
                {habits.length > 1 ? (
                  <HapticPressable
                    haptic="selection"
                    onPress={() => cycleHabit(-1)}
                    style={styles.habitSwitchBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Previous habit"
                  >
                    <Text style={styles.habitSwitchArrow}>‹</Text>
                  </HapticPressable>
                ) : null}

                <View style={styles.habitSwitchLabel}>
                  <Text style={styles.habitSwitchName} numberOfLines={1}>
                    {activeHabit.type === 'quit' ? 'Current Journey' : 'Daily Routine'}
                  </Text>
                  {habits.length > 1 ? (
                    <Text style={styles.habitSwitchCount}>
                      {activeIndex + 1} of {habits.length}
                    </Text>
                  ) : null}
                </View>

                {habits.length > 1 ? (
                  <HapticPressable
                    haptic="selection"
                    onPress={() => cycleHabit(1)}
                    style={styles.habitSwitchBtn}
                    accessibilityRole="button"
                    accessibilityLabel="Next habit"
                  >
                    <Text style={styles.habitSwitchArrow}>›</Text>
                  </HapticPressable>
                ) : null}
              </View>

              <View style={styles.counterRingOuter}>
                <Svg width={RING_SIZE} height={RING_SIZE} style={styles.ringSvg}>
                  {/* Outer track + today arc (full circle when 24h day is completed) */}
                  <Circle
                    cx={RING_CENTER}
                    cy={RING_CENTER}
                    r={OUTER_RADIUS}
                    stroke="#E4E4E7"
                    strokeWidth={OUTER_STROKE}
                    fill="none"
                  />
                  {todayProgress > 0 ? (
                    <Circle
                      cx={RING_CENTER}
                      cy={RING_CENTER}
                      r={OUTER_RADIUS}
                      stroke={BRUTAL.green}
                      strokeWidth={OUTER_STROKE}
                      fill="none"
                      strokeDasharray={`${OUTER_CIRCUMFERENCE} ${OUTER_CIRCUMFERENCE}`}
                      strokeDashoffset={OUTER_CIRCUMFERENCE * (1 - todayProgress)}
                      strokeLinecap="butt"
                      transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
                    />
                  ) : null}

                  {/* Inner track + milestone arc (full circle when milestone is reached) */}
                  <Circle
                    cx={RING_CENTER}
                    cy={RING_CENTER}
                    r={INNER_RADIUS}
                    stroke="#E4E4E7"
                    strokeWidth={INNER_STROKE}
                    fill="none"
                  />
                  {goalProgress > 0 ? (
                    <Circle
                      cx={RING_CENTER}
                      cy={RING_CENTER}
                      r={INNER_RADIUS}
                      stroke={accentColor}
                      strokeWidth={INNER_STROKE}
                      fill="none"
                      strokeDasharray={`${INNER_CIRCUMFERENCE} ${INNER_CIRCUMFERENCE}`}
                      strokeDashoffset={INNER_CIRCUMFERENCE * (1 - goalProgress)}
                      strokeLinecap="round"
                      transform={`rotate(-90 ${RING_CENTER} ${RING_CENTER})`}
                    />
                  ) : null}
                </Svg>

                <View style={styles.counterNumberWrap}>
                  <Text style={styles.counterNumber}>{journeyDay}</Text>
                  <Text style={[styles.counterUnit, { color: accentColor }]}>
                    {journeyDay === 1 ? 'DAY' : 'DAYS'}
                  </Text>
                  <Text style={styles.counterSub}>
                    {goalLeft === 0 ? 'Goal reached' : `${goalLeft} to go`}
                  </Text>
                </View>
              </View>

              <View style={styles.counterActions}>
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

                <HapticPressable
                  onPress={() =>
                    router.push({
                      pathname: '/habit/[id]',
                      params: { id: String(activeHabit.id) },
                    })
                  }
                  style={styles.detailPill}
                >
                  <Text style={styles.detailPillText}>Stats & Edit ›</Text>
                </HapticPressable>
              </View>

              {canCheckIn ? (
                <HapticPressable
                  haptic="success"
                  onPress={() => checkInDay(activeHabit.id)}
                  style={styles.checkInBtn}
                >
                  <Text style={styles.checkInText}>Check in completed day</Text>
                </HapticPressable>
              ) : dayCycle ? (
                <View style={styles.nextCheckInBox}>
                  <Text style={styles.nextCheckInText}>
                    Next check-in in {dayCycle.remainingLabel} ({dayCycle.nextCheckInLabel})
                  </Text>
                </View>
              ) : null}

              {activeHabit.type === 'quit' ? (
                <View style={styles.quitSupportRow}>
                  <HapticPressable
                    onPress={() => setUrgeModalVisible(true)}
                    style={styles.urgeBtn}
                  >
                    <Text style={styles.urgeBtnText}>Feeling an urge?</Text>
                  </HapticPressable>
                  <HapticPressable
                    onPress={() => {
                      setSelectedTrigger(null);
                      setRelapseModalVisible(true);
                    }}
                    style={styles.slipBtn}
                  >
                    <Text style={styles.slipBtnText}>I slipped · Reset</Text>
                  </HapticPressable>
                </View>
              ) : null}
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
                  <Text style={styles.monthName}>{format(monthDate, 'MMMM')}</Text>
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

            {/* Streak Card */}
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
            {/* Reminder card — kept last so the counters stay on top */}
            <View style={styles.glassCard}>
              <View style={styles.reminderHeader}>
                <Text style={styles.reminderTitle}>Reminders</Text>
                <Text
                  style={[
                    styles.reminderStatus,
                    reminderOn && styles.reminderStatusOn,
                  ]}
                >
                  {reminderOn && reminderMinutes !== null
                    ? `Every ${formatInterval(reminderMinutes)}`
                    : 'Off'}
                </Text>
              </View>
              <Text style={styles.reminderSub}>
                Do you need a nudge? Pick how often tugo should remind you.
              </Text>
              <View style={styles.chipRow}>
                {REMINDER_PRESETS.map((minutes) => {
                  const active = reminderOn && reminderMinutes === minutes;
                  return (
                    <HapticPressable
                      key={minutes}
                      haptic={false}
                      onPress={() => {
                        void applyReminder(minutes);
                      }}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {formatInterval(minutes)}
                      </Text>
                    </HapticPressable>
                  );
                })}
                <HapticPressable
                  haptic={false}
                  onPress={() => {
                    setCustomMinutes(String(reminderMinutes ?? 90));
                    setReminderModalVisible(true);
                  }}
                  style={[
                    styles.chip,
                    reminderOn && !reminderIsPreset && styles.chipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      reminderOn && !reminderIsPreset && styles.chipTextActive,
                    ]}
                  >
                    Custom
                  </Text>
                </HapticPressable>
              </View>
              {reminderOn ? (
                <HapticPressable
                  haptic={false}
                  onPress={() => {
                    void stopReminder();
                  }}
                  style={styles.reminderOffBtn}
                >
                  <Text style={styles.reminderOffText}>
                    Turn off reminders
                  </Text>
                </HapticPressable>
              ) : null}
            </View>
          </>
        )}
      </ScrollView>

      {/* Add Habit Modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setAddModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>New Habit</Text>

            <View style={styles.typeRow}>
              {(['build', 'quit'] as HabitType[]).map((t) => (
                <HapticPressable
                  key={t}
                  onPress={() => setNewType(t)}
                  style={[styles.typeBtn, newType === t && styles.typeBtnActive]}
                >
                  <Text
                    style={[
                      styles.typeText,
                      newType === t && styles.typeTextActive,
                    ]}
                  >
                    {t === 'build' ? 'Build' : 'Quit'}
                  </Text>
                </HapticPressable>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder={newType === 'build' ? 'e.g. Reading' : 'e.g. NoFap'}
              placeholderTextColor="#64748B"
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={onAddHabit}
              autoFocus
            />

            <View style={styles.modalActions}>
              <HapticPressable
                style={styles.cancelBtn}
                onPress={() => setAddModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </HapticPressable>
              <HapticPressable
                haptic="success"
                style={styles.modalSaveBtn}
                onPress={onAddHabit}
              >
                <Text style={styles.modalSaveText}>Create</Text>
              </HapticPressable>
            </View>
          </View>
        </View>
      </Modal>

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

      {/* Custom Reminder Modal */}
      <Modal
        visible={reminderModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setReminderModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Custom reminder</Text>
            <Text style={styles.modalSub}>
              How many minutes between reminders? ({MIN_REMINDER_MINUTES}–
              {MAX_REMINDER_MINUTES})
            </Text>
            <TextInput
              style={styles.input}
              value={customMinutes}
              onChangeText={setCustomMinutes}
              keyboardType="number-pad"
              placeholder="90"
              placeholderTextColor="#64748B"
            />
            <View style={styles.modalActions}>
              <HapticPressable
                style={styles.cancelBtn}
                onPress={() => setReminderModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </HapticPressable>
              <HapticPressable
                haptic="success"
                style={styles.modalSaveBtn}
                onPress={applyCustomReminder}
              >
                <Text style={styles.modalSaveText}>Start</Text>
              </HapticPressable>
            </View>
          </View>
        </View>
      </Modal>
      {/* Feeling an Urge Support Modal */}
      <Modal
        visible={urgeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUrgeModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pause & Breathe</Text>
            <Text style={styles.modalSub}>
              Urges peak and pass within minutes. Stay with this moment.
            </Text>

            <View style={styles.breathBox}>
              <Text style={styles.breathTimer}>{urgeSeconds}s</Text>
              <Text style={styles.breathHint}>
                {urgeSeconds > 0
                  ? 'Breathe in 4s · Hold 4s · Out 4s'
                  : 'Well done. You rode out the wave.'}
              </Text>
            </View>

            <View style={styles.whyReminderBox}>
              <Text style={styles.whyReminderLabel}>Remember your why</Text>
              <Text style={styles.whyReminderText}>
                {activeHabit?.motivation
                  ? activeHabit.motivation
                  : 'Do not trade long-term peace and self-respect for a temporary impulse.'}
              </Text>
            </View>

            <HapticPressable
              style={styles.modalSaveBtnFull}
              onPress={() => setUrgeModalVisible(false)}
            >
              <Text style={styles.modalSaveText}>I am staying strong</Text>
            </HapticPressable>
          </View>
        </View>
      </Modal>

      {/* I Slipped / Relapse Modal */}
      <Modal
        visible={relapseModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRelapseModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reset Streak</Text>
            <Text style={styles.modalSub}>
              Every slip is data, not failure. Your best streak ({streaks.best}{' '}
              {streaks.best === 1 ? 'day' : 'days'}) is saved.
            </Text>

            <Text style={styles.fieldLabel}>What triggered it? (Optional)</Text>
            <View style={styles.presetRow}>
              {['Stress', 'Boredom', 'Late night', 'Social media', 'Other'].map(
                (tag) => {
                  const active = selectedTrigger === tag;
                  return (
                    <HapticPressable
                      key={tag}
                      onPress={() =>
                        setSelectedTrigger(active ? null : tag)
                      }
                      style={[
                        styles.presetPill,
                        active && styles.presetPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          active && styles.presetTextActive,
                        ]}
                      >
                        {tag}
                      </Text>
                    </HapticPressable>
                  );
                }
              )}
            </View>

            <View style={styles.modalActions}>
              <HapticPressable
                style={styles.cancelBtn}
                onPress={() => setRelapseModalVisible(false)}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </HapticPressable>
              <HapticPressable
                haptic="medium"
                style={styles.slipConfirmBtn}
                onPress={() => {
                  if (activeHabit) {
                    resetQuitStreak(activeHabit.id, selectedTrigger);
                  }
                  setRelapseModalVisible(false);
                }}
              >
                <Text style={styles.slipConfirmText}>Reset & Start Fresh</Text>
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
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 32, gap: 16 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: BRUTAL.subtle,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  title: { fontSize: 28, fontWeight: '900', color: BRUTAL.ink, marginTop: 2, textTransform: 'uppercase' },
  addHeaderBtn: {
    ...brutalPill(BRUTAL.yellow),
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  addHeaderText: { fontSize: 13, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  counterCard: {
    ...brutalCard(BRUTAL.surface),
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  habitSwitcher: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  habitSwitchBtn: {
    ...brutalPill(BRUTAL.yellow),
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitSwitchArrow: {
    fontSize: 18,
    fontWeight: '900',
    color: BRUTAL.ink,
    marginTop: -2,
  },
  habitSwitchLabel: { flex: 1, alignItems: 'center' },
  habitSwitchName: { fontSize: 14, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  habitSwitchCount: {
    fontSize: 11,
    fontWeight: '700',
    color: BRUTAL.subtle,
    marginTop: 1,
  },
  counterRingOuter: {
    width: 168,
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  counterNumberWrap: {
    width: 104,
    height: 104,
    borderRadius: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: BRUTAL.yellow,
    borderWidth: 3,
    borderColor: BRUTAL.ink,
  },
  counterNumber: { fontSize: 36, fontWeight: '900', color: BRUTAL.ink, lineHeight: 40 },
  counterUnit: {
    fontSize: 11,
    fontWeight: '900',
    color: BRUTAL.ink,
    letterSpacing: 1.2,
    marginTop: 1,
  },
  counterSub: { fontSize: 11, fontWeight: '700', color: BRUTAL.muted, marginTop: 1 },
  counterActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  sincePill: {
    ...brutalPill(BRUTAL.surfaceAlt),
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  sinceText: { fontSize: 12, fontWeight: '800', color: BRUTAL.ink },
  detailPill: {
    ...brutalPill(BRUTAL.blue),
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  detailPillText: { fontSize: 12, fontWeight: '800', color: BRUTAL.ink },
  checkInBtn: {
    ...brutalCard(BRUTAL.lime),
    marginTop: 14,
    width: '100%',
    paddingVertical: 13,
    alignItems: 'center',
  },
  checkInBtnDone: {
    ...brutalCard(BRUTAL.green),
  },
  checkInText: { fontSize: 15, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  checkInTextDone: { color: BRUTAL.ink },
  nextCheckInBox: {
    marginTop: 14,
    width: '100%',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 4,
    backgroundColor: BRUTAL.surfaceAlt,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    alignItems: 'center',
  },
  nextCheckInText: {
    fontSize: 12,
    fontWeight: '800',
    color: BRUTAL.ink,
  },
  quitSupportRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    width: '100%',
  },
  urgeBtn: {
    ...brutalPill(BRUTAL.purple),
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  urgeBtnText: { fontSize: 12, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  slipBtn: {
    ...brutalPill(BRUTAL.red),
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  slipBtnText: { fontSize: 12, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  dayRelapsed: {
    backgroundColor: BRUTAL.red,
    borderColor: BRUTAL.ink,
  },
  dayTextRelapsed: { color: BRUTAL.ink },
  breathBox: {
    ...brutalCard(BRUTAL.purple),
    alignItems: 'center',
    paddingVertical: 18,
    marginBottom: 14,
  },
  breathTimer: { fontSize: 38, fontWeight: '900', color: BRUTAL.ink },
  breathHint: { fontSize: 13, fontWeight: '700', color: BRUTAL.ink, marginTop: 4 },
  whyReminderBox: {
    ...brutalPill(BRUTAL.yellow),
    padding: 14,
    marginBottom: 16,
  },
  whyReminderLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  whyReminderText: { fontSize: 14, fontWeight: '600', color: BRUTAL.ink, lineHeight: 20 },
  modalSaveBtnFull: {
    ...brutalPill(BRUTAL.lime),
    paddingVertical: 13,
    alignItems: 'center',
  },
  presetPillActive: {
    ...brutalPill(BRUTAL.blue),
  },
  presetTextActive: { color: BRUTAL.ink },
  slipConfirmBtn: {
    ...brutalPill(BRUTAL.red),
    flex: 1,
    paddingVertical: 13,
    alignItems: 'center',
  },
  slipConfirmText: { color: BRUTAL.ink, fontWeight: '900', textTransform: 'uppercase' },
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
  dayDone: {
    backgroundColor: BRUTAL.lime,
    borderColor: BRUTAL.ink,
  },
  dayMissed: {
    backgroundColor: '#FDE68A',
    borderColor: BRUTAL.ink,
  },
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
  emptyCard: {
    ...brutalCard(BRUTAL.yellow),
    padding: 24,
    alignItems: 'center',
    marginTop: 24,
  },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  emptySub: { fontSize: 14, fontWeight: '600', color: BRUTAL.ink, marginTop: 6, textAlign: 'center' },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  reminderTitle: { fontSize: 15, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  reminderStatus: { fontSize: 12, fontWeight: '800', color: BRUTAL.subtle, textTransform: 'uppercase' },
  reminderStatusOn: { color: BRUTAL.ink, backgroundColor: BRUTAL.lime, paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1.5, borderColor: BRUTAL.ink },
  reminderSub: {
    fontSize: 13,
    fontWeight: '500',
    color: BRUTAL.muted,
    marginTop: 4,
    marginBottom: 12,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    ...brutalPill(BRUTAL.surfaceAlt),
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { ...brutalPill(BRUTAL.lime) },
  chipText: { fontSize: 13, fontWeight: '800', color: BRUTAL.ink },
  chipTextActive: { color: BRUTAL.ink, fontWeight: '900' },
  reminderOffBtn: {
    ...brutalPill(BRUTAL.red),
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  reminderOffText: { fontSize: 12, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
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
  modalTitle: { fontSize: 20, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase', marginBottom: 10 },
  modalSub: { fontSize: 13, fontWeight: '600', color: BRUTAL.muted, marginBottom: 14 },
  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  typeBtn: {
    ...brutalPill(BRUTAL.surface),
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  typeBtnActive: { ...brutalPill(BRUTAL.yellow) },
  typeText: { color: BRUTAL.ink, fontWeight: '800', textTransform: 'uppercase' },
  typeTextActive: { color: BRUTAL.ink, fontWeight: '900' },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  presetPill: {
    ...brutalPill(BRUTAL.surface),
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  presetText: { fontSize: 13, fontWeight: '800', color: BRUTAL.ink },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    backgroundColor: BRUTAL.surface,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
    borderRadius: 4,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    fontWeight: '700',
    color: BRUTAL.ink,
    marginBottom: 16,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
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

import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRUTAL, brutalCard, brutalPill } from '../constants/brutalism';
import { useUpdateStore } from '../store/updates';

export default function AboutScreen() {
  const {
    checking,
    downloading,
    availableUpdate,
    dismissedForSession,
    lastCheckedAt,
    error: updateError,
    checkForUpdate,
    downloadAndRestart,
    dismissUpdate,
  } = useUpdateStore();

  const currentVersion = Updates.runtimeVersion ?? '1.0.0';
  const updateSource = Updates.isEnabled
    ? Updates.isEmbeddedLaunch
      ? 'Built-in build'
      : `OTA (${Updates.updateId?.slice(0, 8) ?? 'active'})`
    : 'Dev / Expo Go';

  const handleManualCheck = async () => {
    if (!Updates.isEnabled) {
      Alert.alert(
        'OTA Unavailable Here',
        'Over-the-air updates only run in preview or production builds (not Expo Go / dev mode).'
      );
      return;
    }

    const found = await checkForUpdate({ notify: false, forceShow: true });
    if (!found && !useUpdateStore.getState().error) {
      Alert.alert('Up to date', 'You are already running the latest version of Tugo.');
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.circleBtn}>
          <Text style={styles.circleBtnText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>About Tugo</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Why Tugo Was Created */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Why Tugo Was Created</Text>
          <Text style={styles.paragraph}>
            Tugo was built with a simple belief: real change happens one full day at a
            time, in private, without noise or judgment. Most habit trackers either
            overwhelm you with social feeds or expose sensitive goals on your screen.
            Tugo keeps everything offline on your device, protects your privacy with
            discreet reminders, and helps you build discipline—whether you are
            starting a positive daily routine or breaking free from an unwanted
            habit.
          </Text>
        </View>

        {/* Version Info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Version Details</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Current Version</Text>
            <Text style={styles.metaVal}>v{currentVersion}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Available Version</Text>
            <Text
              style={[
                styles.metaVal,
                availableUpdate ? styles.availableHighlight : undefined,
              ]}
            >
              {availableUpdate
                ? `v${availableUpdate.version} (#${availableUpdate.id})`
                : 'Up to date'}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Channel</Text>
            <Text style={styles.metaVal}>{Updates.channel ?? 'local'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Source</Text>
            <Text style={styles.metaVal}>{updateSource}</Text>
          </View>
          {lastCheckedAt ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>Last Checked</Text>
              <Text style={styles.metaVal}>{lastCheckedAt}</Text>
            </View>
          ) : null}
        </View>

        {/* Update Log & Download */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Updates & Changelog</Text>

          {availableUpdate && !dismissedForSession ? (
            <View style={styles.updateBanner}>
              <View style={styles.updateHeader}>
                <Text style={styles.updateTitle}>Update Available</Text>
                <Text style={styles.updateBadge}>
                  v{availableUpdate.version} · #{availableUpdate.id}
                </Text>
              </View>

              {availableUpdate.createdAt ? (
                <Text style={styles.updateTime}>
                  Published: {availableUpdate.createdAt}
                </Text>
              ) : null}

              <View style={styles.logBox}>
                <Text style={styles.logHeading}>What's in this update:</Text>
                {availableUpdate.logs.map((line, i) => (
                  <Text key={i} style={styles.logLine}>
                    • {line}
                  </Text>
                ))}
              </View>

              <View style={styles.updateActions}>
                <Pressable
                  style={styles.laterBtn}
                  onPress={dismissUpdate}
                  disabled={downloading}
                >
                  <Text style={styles.laterText}>Later</Text>
                </Pressable>
                <Pressable
                  style={styles.downloadBtn}
                  onPress={downloadAndRestart}
                  disabled={downloading}
                >
                  {downloading ? (
                    <ActivityIndicator color="#0B0F1A" size="small" />
                  ) : (
                    <Text style={styles.downloadText}>Download Now</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.upToDateBox}>
              <Text style={styles.upToDateTitle}>
                {availableUpdate
                  ? 'Update deferred for later'
                  : 'You are on the latest version'}
              </Text>
              <Text style={styles.upToDateSub}>
                Tugo automatically checks for updates when you open the app and
                notifies you whenever a new release is pushed.
              </Text>
            </View>
          )}

          {updateError ? (
            <Text style={styles.errorText}>{updateError}</Text>
          ) : null}

          <Pressable
            style={[styles.checkBtn, checking && styles.checkBtnDisabled]}
            onPress={handleManualCheck}
            disabled={checking || downloading}
          >
            {checking ? (
              <ActivityIndicator color="#0B0F1A" size="small" />
            ) : (
              <Text style={styles.checkBtnText}>Check for Updates</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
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
  headerTitle: { fontSize: 18, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  spacer: { width: 40 },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, gap: 14 },
  card: {
    ...brutalCard(BRUTAL.surface),
    padding: 16,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: BRUTAL.ink,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
    color: BRUTAL.muted,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderTopWidth: 2,
    borderTopColor: BRUTAL.ink,
  },
  metaKey: { fontSize: 13, fontWeight: '700', color: BRUTAL.subtle },
  metaVal: { fontSize: 13, fontWeight: '900', color: BRUTAL.ink },
  availableHighlight: { color: BRUTAL.ink, backgroundColor: BRUTAL.lime, paddingHorizontal: 6 },
  updateBanner: {
    ...brutalCard(BRUTAL.lime),
    padding: 14,
  },
  updateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  updateTitle: { fontSize: 15, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  updateBadge: {
    fontSize: 11,
    fontWeight: '900',
    color: BRUTAL.yellow,
    backgroundColor: BRUTAL.ink,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  updateTime: { fontSize: 11, fontWeight: '700', color: BRUTAL.muted, marginTop: 4 },
  logBox: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 2,
    borderTopColor: BRUTAL.ink,
  },
  logHeading: { fontSize: 12, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase', marginBottom: 4 },
  logLine: { fontSize: 13, fontWeight: '600', color: BRUTAL.ink, lineHeight: 20 },
  updateActions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  laterBtn: {
    ...brutalPill(BRUTAL.surface),
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  laterText: { color: BRUTAL.ink, fontWeight: '800', fontSize: 13, textTransform: 'uppercase' },
  downloadBtn: {
    ...brutalPill(BRUTAL.yellow),
    flex: 1.5,
    paddingVertical: 11,
    alignItems: 'center',
  },
  downloadText: { color: BRUTAL.ink, fontWeight: '900', fontSize: 13, textTransform: 'uppercase' },
  upToDateBox: {
    padding: 12,
    borderRadius: 4,
    backgroundColor: BRUTAL.surfaceAlt,
    borderWidth: 2,
    borderColor: BRUTAL.ink,
  },
  upToDateTitle: { fontSize: 13, fontWeight: '900', color: BRUTAL.ink, textTransform: 'uppercase' },
  upToDateSub: { fontSize: 12, fontWeight: '500', color: BRUTAL.muted, marginTop: 4, lineHeight: 18 },
  errorText: { fontSize: 12, fontWeight: '700', color: BRUTAL.red, marginTop: 10 },
  checkBtn: {
    ...brutalPill(BRUTAL.blue),
    marginTop: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  checkBtnDisabled: { opacity: 0.7 },
  checkBtnText: { color: BRUTAL.ink, fontWeight: '900', fontSize: 14, textTransform: 'uppercase' },
});

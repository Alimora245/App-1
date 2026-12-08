import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StoreProvider, useStore } from './src/store';
import { useUI } from './src/prefs';
import type { IconName } from './src/ui';
import { rescheduleAll } from './src/notifications';
import Today from './src/screens/Today';
import Medications from './src/screens/Medications';
import Events from './src/screens/Events';
import Documents from './src/screens/Documents';
import Tasks from './src/screens/Tasks';
import Settings from './src/screens/Settings';
import Onboarding from './src/screens/Onboarding';

export type TabKey = 'today' | 'meds' | 'events' | 'docs' | 'tasks';

/** Keeps the phone's scheduled notifications in step with the data. */
function NotificationSync() {
  const { state, ready } = useStore();
  const { lang } = useUI();
  const { medications, events, tasks, settings, mode, members } = state;
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      rescheduleAll(state, lang).catch((e) => console.warn('notifications', e));
    }, 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, lang, medications, events, tasks, settings.notifications, mode, members]);
  return null;
}

/** Applies the language direction to the web page (native uses the root view's style). */
function useWebDirection(rtl: boolean, lang: string) {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [rtl, lang]);
}

function Main() {
  const { state, ready } = useStore();
  const { L, c, rtl, lang } = useUI();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('today');
  const [settingsOpen, setSettingsOpen] = useState(false);
  useWebDirection(rtl, lang);

  const root = [
    styles.root,
    { backgroundColor: c.bg },
    Platform.OS === 'web' ? null : { direction: rtl ? ('rtl' as const) : ('ltr' as const) },
  ];

  const tabs: { key: TabKey; label: string; icon: IconName; iconActive: IconName }[] = [
    { key: 'today', label: L('اليوم', 'Today'), icon: 'home-outline', iconActive: 'home' },
    { key: 'meds', label: L('الأدوية', 'Medicines'), icon: 'medkit-outline', iconActive: 'medkit' },
    { key: 'events', label: L('المواعيد', 'Schedule'), icon: 'calendar-outline', iconActive: 'calendar' },
    { key: 'docs', label: L('المستندات', 'Docs'), icon: 'document-text-outline', iconActive: 'document-text' },
    { key: 'tasks', label: L('المهام', 'To-do'), icon: 'checkbox-outline', iconActive: 'checkbox' },
  ];

  let body: React.ReactNode;
  if (!ready) {
    body = (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  } else if (state.mode === null) {
    body = <Onboarding />;
  } else if (settingsOpen) {
    body = <Settings onClose={() => setSettingsOpen(false)} />;
  } else {
    body = (
      <>
        <View style={{ flex: 1 }}>
          {tab === 'today' && <Today go={setTab} openSettings={() => setSettingsOpen(true)} />}
          {tab === 'meds' && <Medications />}
          {tab === 'events' && <Events />}
          {tab === 'docs' && <Documents />}
          {tab === 'tasks' && <Tasks />}
        </View>
        <View style={[styles.tabBar, { backgroundColor: c.card, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, 8) }]}>
          {tabs.map((t) => {
            const active = t.key === tab;
            const col = active ? c.primary : c.muted;
            return (
              <Pressable
                key={t.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setTab(t.key)}
                style={styles.tab}
              >
                <Ionicons name={active ? t.iconActive : t.icon} size={24} color={col} />
                <Text style={[styles.tabLabel, { color: col }]} numberOfLines={1}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </>
    );
  }

  return (
    <View style={root}>
      <StatusBar style={c.scheme === 'dark' ? 'light' : 'dark'} />
      {ready ? <NotificationSync /> : null}
      {body}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Main />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 8 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 12, fontWeight: '600' },
});

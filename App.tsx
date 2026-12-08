import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StoreProvider, useStore } from './src/store';
import { colors } from './src/theme';
import type { IconName } from './src/ui';
import Today from './src/screens/Today';
import Medications from './src/screens/Medications';
import Appointments from './src/screens/Appointments';
import Reports from './src/screens/Reports';
import Tasks from './src/screens/Tasks';
import Family from './src/screens/Family';
import Onboarding from './src/screens/Onboarding';

export type TabKey = 'today' | 'meds' | 'appts' | 'reports' | 'tasks';

const TABS: { key: TabKey; label: string; icon: IconName; iconActive: IconName }[] = [
  { key: 'today', label: 'اليوم', icon: 'home-outline', iconActive: 'home' },
  { key: 'meds', label: 'الأدوية', icon: 'medkit-outline', iconActive: 'medkit' },
  { key: 'appts', label: 'المواعيد', icon: 'calendar-outline', iconActive: 'calendar' },
  { key: 'reports', label: 'التحاليل', icon: 'document-text-outline', iconActive: 'document-text' },
  { key: 'tasks', label: 'المهام', icon: 'checkbox-outline', iconActive: 'checkbox' },
];

function Main() {
  const { state, ready } = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>('today');
  const [familyOpen, setFamilyOpen] = useState(false);

  if (!ready) {
    return (
      <View style={[styles.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (state.members.length === 0) {
    return (
      <View style={styles.root}>
        <Onboarding />
      </View>
    );
  }

  if (familyOpen) {
    return (
      <View style={styles.root}>
        <Family onClose={() => setFamilyOpen(false)} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={{ flex: 1 }}>
        {tab === 'today' && <Today go={setTab} openFamily={() => setFamilyOpen(true)} />}
        {tab === 'meds' && <Medications />}
        {tab === 'appts' && <Appointments />}
        {tab === 'reports' && <Reports />}
        {tab === 'tasks' && <Tasks />}
      </View>
      <View style={[styles.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Pressable
              key={t.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setTab(t.key)}
              style={styles.tab}
            >
              <Ionicons name={active ? t.iconActive : t.icon} size={24} color={active ? colors.primary : colors.muted} />
              <Text style={[styles.tabLabel, { color: active ? colors.primary : colors.muted }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="dark" />
        <Main />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  // Native: `direction: 'rtl'` lays out the whole app right-to-left without an app restart.
  // Web: index.ts sets dir="rtl" on the page instead (react-native-web rejects this style).
  root: { flex: 1, backgroundColor: colors.bg, ...(Platform.OS === 'web' ? null : { direction: 'rtl' as const }) },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 12, fontWeight: '600' },
});

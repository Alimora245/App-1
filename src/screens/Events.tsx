import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { helpers, isFamily, memberById, newId, sortedEvents, useStore } from '../store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Empty,
  Field,
  IconName,
  MemberPicker,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Segmented,
  Sheet,
  T,
  notify,
  useConfirm,
  useStyles,
} from '../ui';
import { UI, useUI } from '../prefs';
import { space } from '../theme';
import { CalEvent, EventKind } from '../types';
import { addDays, dateKey, isValidDateKey, normalizeTime } from '../dates';

export function kindInfo(kind: EventKind, L: UI['L']): { label: string; icon: IconName } {
  switch (kind) {
    case 'appointment':
      return { label: L('موعد طبي', 'Appointment'), icon: 'medkit-outline' };
    case 'exam':
      return { label: L('اختبار', 'Exam'), icon: 'school-outline' };
    case 'reminder':
      return { label: L('تذكير', 'Reminder'), icon: 'notifications-outline' };
    default:
      return { label: L('أخرى', 'Other'), icon: 'bookmark-outline' };
  }
}

const KINDS: EventKind[] = ['appointment', 'exam', 'reminder', 'other'];
const REMIND_OPTIONS = [0, 15, 60, 180, 1440, 2880, 10080];

export function remindLabel(min: number, L: UI['L']): string {
  if (min === 0) return L('في الموعد', 'At time');
  if (min < 60) return L(`قبل ${min} د`, `${min} min before`);
  if (min < 1440) return L(min === 60 ? 'قبل ساعة' : `قبل ${min / 60} ساعات`, `${min / 60} h before`);
  if (min === 10080) return L('قبل أسبوع', '1 week before');
  return L(min === 1440 ? 'قبل يوم' : `قبل ${min / 1440} أيام`, `${min / 1440} day${min > 1440 ? 's' : ''} before`);
}

export function EventCard({ ev, onPress }: { ev: CalEvent; onPress?: () => void }) {
  const { state } = useStore();
  const { L, c, fmt } = useUI();
  const companion = memberById(state, ev.companionId);
  const today = dateKey();
  const soon = ev.date >= today && ev.date <= addDays(today, 2);
  const k = kindInfo(ev.kind, L);
  return (
    <Card onPress={onPress} style={soon ? { borderColor: c.primary } : undefined}>
      <Row style={{ gap: space.sm }}>
        <Ionicons name={k.icon} size={20} color={c.primary} />
        <T style={{ flex: 1, fontWeight: '700' }}>{ev.title}</T>
        {soon ? <Badge label={fmt.rel(ev.date)} tone="primary" /> : <Badge label={k.label} />}
      </Row>
      <Muted style={{ marginTop: 4 }}>
        {fmt.rel(ev.date)} — {fmt.time(ev.time)}
      </Muted>
      {ev.place || ev.who ? <Muted>{[ev.place, ev.who].filter(Boolean).join(' · ')}</Muted> : null}
      {ev.remind.length ? (
        <Muted style={{ fontSize: 12, marginTop: 2 }}>
          🔔 {ev.remind.slice().sort((a, b) => b - a).map((m) => remindLabel(m, L)).join(L('، ', ', '))}
        </Muted>
      ) : null}
      {isFamily(state) ? (
        <Row style={{ gap: space.sm, marginTop: space.sm }}>
          <Avatar member={companion} size={22} />
          <Muted>{companion ? L(`يرافقه: ${companion.name}`, `Going: ${companion.name}`) : L('لم يُحدَّد من يرافقه', 'Nobody assigned to go')}</Muted>
        </Row>
      ) : null}
      {ev.notes ? <Muted style={{ marginTop: 4 }}>📝 {ev.notes}</Muted> : null}
    </Card>
  );
}

type Filter = 'all' | EventKind;

export default function Events() {
  const { state, dispatch } = useStore();
  const { L } = useUI();
  const s = useStyles();
  const confirm = useConfirm();
  const [draft, setDraft] = useState<CalEvent | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const family = isFamily(state);

  const today = dateKey();
  const all = sortedEvents(state).filter((e) => filter === 'all' || e.kind === filter);
  const upcoming = all.filter((e) => e.date >= today);
  const past = all.filter((e) => e.date < today).reverse();

  const open = (e?: CalEvent) =>
    setDraft(
      e ?? {
        id: '',
        kind: filter === 'all' ? 'appointment' : filter,
        title: '',
        place: '',
        who: '',
        date: addDays(today, 1),
        time: '09:00',
        companionId: null,
        notes: '',
        remind: [60, 1440],
      },
    );

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) return notify(L('ناقص', 'Missing'), L('اكتب العنوان.', 'Enter a title.'));
    if (!isValidDateKey(draft.date)) return notify(L('تاريخ غير صحيح', 'Invalid date'), L('اكتب التاريخ بصيغة 2026-12-31.', 'Use the format 2026-12-31.'));
    const time = normalizeTime(draft.time);
    if (!time) return notify(L('وقت غير صحيح', 'Invalid time'), L('اكتب الوقت بصيغة 24 ساعة، مثل 09:30.', 'Use 24-hour time, like 09:30.'));
    dispatch({
      type: 'upsertEvent',
      event: {
        ...draft,
        id: draft.id || newId(),
        time,
        title: draft.title.trim(),
        place: draft.place.trim(),
        who: draft.who.trim(),
        notes: draft.notes.trim(),
      },
    });
    setDraft(null);
  };

  const toggleRemind = (m: number) => {
    if (!draft) return;
    const has = draft.remind.includes(m);
    setDraft({ ...draft, remind: has ? draft.remind.filter((x) => x !== m) : [...draft.remind, m] });
  };

  return (
    <Screen
      title={L('المواعيد', 'Schedule')}
      subtitle={L('مواعيد، اختبارات، وتذكيرات — مع تنبيه قبلها', 'Appointments, exams and reminders — with alerts before')}
      action={<Button label={L('جديد', 'New')} icon="add" small onPress={() => open()} />}
    >
      <View style={[s.chipWrap, { marginTop: space.md }]}>
        <Chip label={L('الكل', 'All')} selected={filter === 'all'} onPress={() => setFilter('all')} />
        {KINDS.map((k) => {
          const info = kindInfo(k, L);
          return <Chip key={k} label={info.label} icon={info.icon} selected={filter === k} onPress={() => setFilter(k)} />;
        })}
      </View>

      <SectionTitle>{L('القادمة', 'Upcoming')}</SectionTitle>
      {upcoming.length === 0 ? (
        <Empty icon="calendar-outline" text={L('لا يوجد شيء قادم.', 'Nothing coming up.')} />
      ) : (
        upcoming.map((e) => <EventCard key={e.id} ev={e} onPress={() => open(e)} />)
      )}

      {past.length > 0 ? (
        <SectionTitle
          action={
            <Button
              label={showPast ? L('إخفاء', 'Hide') : L(`عرض (${past.length})`, `Show (${past.length})`)}
              kind="ghost"
              small
              onPress={() => setShowPast(!showPast)}
            />
          }
        >
          {L('السابقة', 'Past')}
        </SectionTitle>
      ) : null}
      {showPast ? past.map((e) => <EventCard key={e.id} ev={e} onPress={() => open(e)} />) : null}

      <Sheet
        visible={!!draft}
        title={draft?.id ? L('تعديل', 'Edit') : L('جديد', 'New')}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm(L('حذف؟', 'Delete?'), draft.title, () => {
                  dispatch({ type: 'removeEvent', id: draft.id });
                  setDraft(null);
                }, L('حذف', 'Delete'))
            : undefined
        }
      >
        {draft ? (
          <>
            <Segmented
              label={L('النوع', 'Type')}
              value={draft.kind}
              options={KINDS.map((k) => ({ value: k, ...kindInfo(k, L) }))}
              onChange={(kind) => setDraft({ ...draft, kind })}
            />
            <Field
              label={L('العنوان', 'Title')}
              placeholder={
                draft.kind === 'exam'
                  ? L('مثال: اختبار الرياضيات', 'e.g. Math exam')
                  : draft.kind === 'appointment'
                    ? L('مثال: مراجعة عيادة القلب', 'e.g. Cardiology check-up')
                    : L('مثال: تجديد الجواز', 'e.g. Renew passport')
              }
              value={draft.title}
              onChangeText={(title) => setDraft({ ...draft, title })}
            />
            <Field label={L('المكان', 'Place')} value={draft.place} onChangeText={(place) => setDraft({ ...draft, place })} />
            <Field
              label={draft.kind === 'appointment' ? L('الطبيب', 'Doctor') : L('مع من / المسؤول', 'With / contact')}
              value={draft.who}
              onChangeText={(who) => setDraft({ ...draft, who })}
            />
            <View style={[s.chipWrap, { marginBottom: space.sm }]}>
              {[0, 1, 2, 7].map((d) => {
                const k = addDays(today, d);
                return (
                  <Chip
                    key={d}
                    label={d === 7 ? L('بعد أسبوع', 'In a week') : d === 2 ? L('بعد غد', 'In 2 days') : L(d === 0 ? 'اليوم' : 'غداً', d === 0 ? 'Today' : 'Tomorrow')}
                    selected={draft.date === k}
                    onPress={() => setDraft({ ...draft, date: k })}
                  />
                );
              })}
            </View>
            <Row style={{ gap: space.sm }}>
              <View style={{ flex: 3 }}>
                <Field label={L('التاريخ', 'Date')} placeholder="2026-12-31" value={draft.date} onChangeText={(date) => setDraft({ ...draft, date })} />
              </View>
              <View style={{ flex: 2 }}>
                <Field label={L('الوقت', 'Time')} placeholder="09:30" value={draft.time} onChangeText={(time) => setDraft({ ...draft, time })} />
              </View>
            </Row>
            <T style={s.label}>{L('ذكّرني', 'Remind me')}</T>
            <View style={[s.chipWrap, { marginBottom: space.md }]}>
              {REMIND_OPTIONS.map((m) => (
                <Chip key={m} label={remindLabel(m, L)} selected={draft.remind.includes(m)} onPress={() => toggleRemind(m)} />
              ))}
            </View>
            {family ? (
              <MemberPicker
                label={L('من يرافقه؟', 'Who goes along?')}
                members={helpers(state)}
                value={draft.companionId}
                onChange={(companionId) => setDraft({ ...draft, companionId })}
              />
            ) : null}
            <Field
              label={L('ملاحظات', 'Notes')}
              placeholder={L('مثال: صائم من الليل، إحضار الهوية', 'e.g. fasting from midnight, bring ID')}
              multiline
              value={draft.notes}
              onChangeText={(notes) => setDraft({ ...draft, notes })}
            />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

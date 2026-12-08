import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { memberById, newId, siblings, sortedAppointments, useStore } from '../store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  confirm,
  Empty,
  Field,
  MemberPicker,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  T,
  notify,
  styles,
} from '../ui';
import { colors, space } from '../theme';
import { Appointment } from '../types';
import { addDays, dateKey, formatTime, isValidDateKey, normalizeTime, relativeDay } from '../dates';

export function AppointmentCard({ appt, onPress }: { appt: Appointment; onPress?: () => void }) {
  const { state } = useStore();
  const companion = memberById(state, appt.companionId);
  const today = dateKey();
  const soon = appt.date >= today && appt.date <= addDays(today, 2);
  return (
    <Card onPress={onPress} style={soon ? { borderColor: colors.primary } : undefined}>
      <Row style={{ gap: space.sm }}>
        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
        <T style={{ flex: 1, fontWeight: '700' }}>{appt.title}</T>
        {soon ? <Badge label={relativeDay(appt.date)} tone="primary" /> : null}
      </Row>
      <Muted style={{ marginTop: 4 }}>
        {relativeDay(appt.date)} — {formatTime(appt.time)}
      </Muted>
      {appt.place || appt.doctor ? (
        <Muted>{[appt.place, appt.doctor && `د. ${appt.doctor}`].filter(Boolean).join(' · ')}</Muted>
      ) : null}
      <Row style={{ gap: space.sm, marginTop: space.sm }}>
        <Avatar member={companion} size={22} />
        <Muted>{companion ? `يرافقه: ${companion.name}` : 'لم يُحدَّد من يرافقه'}</Muted>
      </Row>
      {appt.notes ? <Muted style={{ marginTop: 4 }}>📝 {appt.notes}</Muted> : null}
    </Card>
  );
}

type Draft = Omit<Appointment, 'id'> & { id: string };

export default function Appointments() {
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [showPast, setShowPast] = useState(false);

  const today = dateKey();
  const all = sortedAppointments(state);
  const upcoming = all.filter((a) => a.date >= today);
  const past = all.filter((a) => a.date < today).reverse();

  const open = (a?: Appointment) =>
    setDraft(
      a ?? { id: '', title: '', place: '', doctor: '', date: addDays(today, 1), time: '09:00', companionId: null, notes: '' },
    );

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) return notify('ناقص', 'اكتب نوع الموعد، مثل: مراجعة القلب.');
    if (!isValidDateKey(draft.date)) return notify('تاريخ غير صحيح', 'اكتب التاريخ بصيغة 2026-12-31.');
    const time = normalizeTime(draft.time);
    if (!time) return notify('وقت غير صحيح', 'اكتب الوقت بصيغة 24 ساعة، مثل 09:30.');
    dispatch({
      type: 'upsertAppointment',
      appt: { ...draft, id: draft.id || newId(), time, title: draft.title.trim(), place: draft.place.trim(), doctor: draft.doctor.trim(), notes: draft.notes.trim() },
    });
    setDraft(null);
  };

  return (
    <Screen
      title="المواعيد"
      subtitle="مواعيد المستشفى والعيادات"
      action={<Button label="موعد" icon="add" small onPress={() => open()} />}
    >
      <SectionTitle>القادمة</SectionTitle>
      {upcoming.length === 0 ? (
        <Empty icon="calendar-outline" text="لا توجد مواعيد قادمة." />
      ) : (
        upcoming.map((a) => <AppointmentCard key={a.id} appt={a} onPress={() => open(a)} />)
      )}

      {past.length > 0 ? (
        <SectionTitle
          action={<Button label={showPast ? 'إخفاء' : `عرض (${past.length})`} kind="ghost" small onPress={() => setShowPast(!showPast)} />}
        >
          السابقة
        </SectionTitle>
      ) : null}
      {showPast ? past.map((a) => <AppointmentCard key={a.id} appt={a} onPress={() => open(a)} />) : null}

      <Sheet
        visible={!!draft}
        title={draft?.id ? 'تعديل الموعد' : 'موعد جديد'}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm('حذف الموعد؟', draft.title, () => {
                  dispatch({ type: 'removeAppointment', id: draft.id });
                  setDraft(null);
                }, 'حذف')
            : undefined
        }
      >
        {draft ? (
          <>
            <Field label="الموعد" placeholder="مثال: مراجعة عيادة القلب" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
            <Field label="المكان" placeholder="المستشفى أو العيادة" value={draft.place} onChangeText={(place) => setDraft({ ...draft, place })} />
            <Field label="الطبيب" value={draft.doctor} onChangeText={(doctor) => setDraft({ ...draft, doctor })} />
            <View style={[styles.chipWrap, { marginBottom: space.sm }]}>
              {[0, 1, 2, 7].map((d) => {
                const k = addDays(today, d);
                return (
                  <Chip
                    key={d}
                    label={d === 7 ? 'بعد أسبوع' : relativeDay(k)}
                    selected={draft.date === k}
                    onPress={() => setDraft({ ...draft, date: k })}
                  />
                );
              })}
            </View>
            <Row style={{ gap: space.sm }}>
              <View style={{ flex: 3 }}>
                <Field label="التاريخ" placeholder="2026-12-31" value={draft.date} onChangeText={(date) => setDraft({ ...draft, date })} />
              </View>
              <View style={{ flex: 2 }}>
                <Field label="الوقت" placeholder="09:30" value={draft.time} onChangeText={(time) => setDraft({ ...draft, time })} />
              </View>
            </Row>
            <MemberPicker
              label="من يرافقه؟"
              members={siblings(state)}
              value={draft.companionId}
              onChange={(companionId) => setDraft({ ...draft, companionId })}
            />
            <Field label="ملاحظات" placeholder="مثال: صائم من الليل، إحضار التحاليل السابقة" multiline value={draft.notes} onChangeText={(notes) => setDraft({ ...draft, notes })} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

import React from 'react';
import { View } from 'react-native';
import { doseSlotsFor, memberById, parents, sortedAppointments, useStore, visitorForWeek } from '../store';
import { Avatar, Button, Card, Empty, IconButton, Muted, Row, Screen, SectionTitle, T } from '../ui';
import { colors, space } from '../theme';
import { dateKey, formatDate } from '../dates';
import { DoseRow } from './Medications';
import { AppointmentCard } from './Appointments';
import { TaskRow } from './Tasks';
import type { TabKey } from '../../App';

export default function Today({ go, openFamily }: { go: (t: TabKey) => void; openFamily: () => void }) {
  const { state } = useStore();
  const today = dateKey();
  const me = memberById(state, state.meId);
  const parentNames = parents(state).map((p) => p.name).join(' و ');

  const slots = doseSlotsFor(state, today);
  const pending = slots.filter((s) => !s.log);
  const given = slots.length - pending.length;

  const nextAppt = sortedAppointments(state).find((a) => a.date >= today);
  const visitor = visitorForWeek(state, today);
  const myTasks = state.tasks.filter((t) => !t.done && t.assignedTo === state.meId).slice(0, 3);

  return (
    <Screen
      title={me ? `أهلاً ${me.name}` : 'اليوم'}
      subtitle={`${formatDate(today)}${parentNames ? ` — رعاية ${parentNames}` : ''}`}
      action={<IconButton icon="people-circle-outline" label="العائلة" onPress={openFamily} />}
    >
      {/* Summary strip */}
      <Row style={{ gap: space.sm, marginTop: space.md }}>
        <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }} onPress={() => go('meds')}>
          <T style={{ fontSize: 26, fontWeight: '800', color: pending.length ? colors.warn : colors.done, textAlign: 'center' }}>
            {given}/{slots.length}
          </T>
          <Muted style={{ textAlign: 'center' }}>جرعات اليوم</Muted>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }} onPress={() => go('tasks')}>
          <Avatar member={visitor} size={34} />
          <Muted style={{ textAlign: 'center', marginTop: 4 }} numberOfLines={1}>
            {visitor ? `زيارة: ${visitor.name}` : 'دور الزيارة'}
          </Muted>
        </Card>
      </Row>

      <SectionTitle action={<Button label="الكل" kind="ghost" small onPress={() => go('meds')} />}>
        الأدوية المتبقية اليوم
      </SectionTitle>
      {slots.length === 0 ? (
        <Empty icon="medkit-outline" text="أضف أدوية الوالد/الوالدة من تبويب الأدوية." />
      ) : pending.length === 0 ? (
        <Card style={{ backgroundColor: colors.doneSoft, borderColor: colors.doneSoft }}>
          <T style={{ color: colors.done, fontWeight: '700' }}>✓ أُعطيت كل جرعات اليوم. جزاكم الله خيراً.</T>
        </Card>
      ) : (
        pending.map((s) => <DoseRow key={`${s.med.id}-${s.time}`} slot={s} date={today} />)
      )}

      <SectionTitle action={<Button label="الكل" kind="ghost" small onPress={() => go('appts')} />}>
        الموعد القادم
      </SectionTitle>
      {nextAppt ? (
        <AppointmentCard appt={nextAppt} onPress={() => go('appts')} />
      ) : (
        <Empty icon="calendar-outline" text="لا توجد مواعيد قادمة." />
      )}

      <SectionTitle action={<Button label="الكل" kind="ghost" small onPress={() => go('tasks')} />}>
        مهامي
      </SectionTitle>
      {myTasks.length === 0 ? (
        <Muted>لا توجد مهام مسندة إليك.</Muted>
      ) : (
        <View>{myTasks.map((t) => <TaskRow key={t.id} task={t} />)}</View>
      )}
    </Screen>
  );
}

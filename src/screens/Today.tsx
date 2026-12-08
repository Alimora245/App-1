import React from 'react';
import { View } from 'react-native';
import { caredFor, doseSlotsFor, isFamily, memberById, sortedEvents, useStore, visitorForWeek } from '../store';
import { Avatar, Button, Card, Empty, IconButton, Muted, Row, Screen, SectionTitle, T } from '../ui';
import { useUI } from '../prefs';
import { space } from '../theme';
import { addDays, dateKey } from '../dates';
import { DoseRow } from './Medications';
import { EventCard } from './Events';
import { TaskRow } from './Tasks';
import type { TabKey } from '../../App';

export default function Today({ go, openSettings }: { go: (t: TabKey) => void; openSettings: () => void }) {
  const { state } = useStore();
  const { L, c, fmt } = useUI();
  const family = isFamily(state);
  const today = dateKey();
  const me = memberById(state, state.meId);
  const care = caredFor(state).map((p) => p.name).join(L(' و', ' & '));

  const slots = doseSlotsFor(state, today);
  const pending = slots.filter((x) => !x.log);
  const given = slots.length - pending.length;

  // Everything in the next 7 days, soonest first.
  const soon = sortedEvents(state).filter((e) => e.date >= today && e.date <= addDays(today, 7)).slice(0, 3);
  const visitor = family ? visitorForWeek(state, today) : undefined;
  const myTasks = state.tasks
    .filter((t) => !t.done && (!family || t.assignedTo === state.meId))
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    .slice(0, 4);

  return (
    <Screen
      title={me ? L(`أهلاً ${me.name}`, `Hi ${me.name}`) : L('اليوم', 'Today')}
      subtitle={`${fmt.date(today)}${family && care ? L(` — رعاية ${care}`, ` — caring for ${care}`) : ''}`}
      action={<IconButton icon="settings-outline" label={L('الإعدادات', 'Settings')} onPress={openSettings} />}
    >
      <Row style={{ gap: space.sm, marginTop: space.md }}>
        <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }} onPress={() => go('meds')}>
          <T style={{ fontSize: 26, fontWeight: '800', color: pending.length ? c.warn : c.done, textAlign: 'center' }}>
            {given}/{slots.length}
          </T>
          <Muted style={{ textAlign: 'center' }}>{L('جرعات اليوم', "Today's doses")}</Muted>
        </Card>
        {family ? (
          <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }} onPress={() => go('tasks')}>
            <Avatar member={visitor} size={34} />
            <Muted style={{ textAlign: 'center', marginTop: 4 }} numberOfLines={1}>
              {visitor ? L(`زيارة: ${visitor.name}`, `Visit: ${visitor.name}`) : L('دور الزيارة', 'Visit turn')}
            </Muted>
          </Card>
        ) : (
          <Card style={{ flex: 1, alignItems: 'center', marginBottom: 0 }} onPress={() => go('events')}>
            <T style={{ fontSize: 26, fontWeight: '800', color: c.primary, textAlign: 'center' }}>{soon.length}</T>
            <Muted style={{ textAlign: 'center' }}>{L('هذا الأسبوع', 'This week')}</Muted>
          </Card>
        )}
      </Row>

      <SectionTitle action={<Button label={L('الكل', 'All')} kind="ghost" small onPress={() => go('meds')} />}>
        {L('الأدوية المتبقية اليوم', 'Doses left today')}
      </SectionTitle>
      {slots.length === 0 ? (
        <Empty icon="medkit-outline" text={L('لا توجد أدوية. أضفها من تبويب الأدوية.', 'No medicines. Add them in the Medicines tab.')} />
      ) : pending.length === 0 ? (
        <Card style={{ backgroundColor: c.doneSoft, borderColor: c.doneSoft }}>
          <T style={{ color: c.done, fontWeight: '700' }}>{L('✓ تمت كل جرعات اليوم.', '✓ All of today’s doses are done.')}</T>
        </Card>
      ) : (
        pending.map((x) => <DoseRow key={`${x.med.id}-${x.time}`} slot={x} date={today} />)
      )}

      <SectionTitle action={<Button label={L('الكل', 'All')} kind="ghost" small onPress={() => go('events')} />}>
        {L('القادم خلال أسبوع', 'Coming up this week')}
      </SectionTitle>
      {soon.length ? (
        soon.map((e) => <EventCard key={e.id} ev={e} onPress={() => go('events')} />)
      ) : (
        <Empty icon="calendar-outline" text={L('لا مواعيد ولا اختبارات هذا الأسبوع.', 'No appointments or exams this week.')} />
      )}

      <SectionTitle action={<Button label={L('الكل', 'All')} kind="ghost" small onPress={() => go('tasks')} />}>
        {family ? L('مهامي', 'My tasks') : L('المهام', 'To-do')}
      </SectionTitle>
      {myTasks.length === 0 ? (
        <Muted>{L('لا توجد مهام مفتوحة.', 'No open tasks.')}</Muted>
      ) : (
        <View>{myTasks.map((t) => <TaskRow key={t.id} task={t} />)}</View>
      )}
    </Screen>
  );
}

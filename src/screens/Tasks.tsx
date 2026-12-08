import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { memberById, newId, siblings, useStore, visitorForWeek } from '../store';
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
import { Task } from '../types';
import { addDays, dateKey, formatTimestamp, isValidDateKey, relativeDay, weekStart } from '../dates';

export function TaskRow({ task, onEdit }: { task: Task; onEdit?: () => void }) {
  const { state, dispatch } = useStore();
  const who = memberById(state, task.assignedTo);
  const doneBy = memberById(state, task.doneBy);
  const overdue = !task.done && task.dueDate !== null && task.dueDate < dateKey();
  return (
    <Card onPress={onEdit} style={task.done ? { opacity: 0.65 } : overdue ? { borderColor: colors.warn } : undefined}>
      <Row style={{ gap: space.md }}>
        <Ionicons
          name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
          size={28}
          color={task.done ? colors.done : colors.muted}
          onPress={() => dispatch({ type: 'toggleTask', id: task.id, by: state.meId })}
          accessibilityLabel={task.done ? 'إلغاء الإنجاز' : 'تم'}
        />
        <View style={{ flex: 1 }}>
          <T style={[{ fontWeight: '600' }, task.done && { textDecorationLine: 'line-through' }]}>{task.title}</T>
          <Row style={{ gap: space.sm, marginTop: 4, flexWrap: 'wrap' }}>
            {task.dueDate ? <Badge label={relativeDay(task.dueDate)} tone={overdue ? 'warn' : 'muted'} /> : null}
            {task.done && task.doneAt ? (
              <Muted style={{ fontSize: 12, color: colors.done }}>
                ✓ {doneBy?.name ?? ''} {formatTimestamp(task.doneAt)}
              </Muted>
            ) : null}
          </Row>
        </View>
        {who ? <Avatar member={who} size={28} /> : <Muted style={{ fontSize: 12 }}>غير مسندة</Muted>}
      </Row>
    </Card>
  );
}

type Draft = Omit<Task, 'id'> & { id: string; dueText: string };
type Filter = 'mine' | 'open' | 'done';

export default function Tasks() {
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<Filter>('open');

  const today = dateKey();
  const visitor = visitorForWeek(state, today);
  const nextVisitor = visitorForWeek(state, addDays(weekStart(today), 7));

  const tasks = state.tasks
    .filter((t) => (filter === 'done' ? t.done : !t.done))
    .filter((t) => (filter === 'mine' ? t.assignedTo === state.meId : true))
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));

  const open = (t?: Task) =>
    setDraft(
      t
        ? { ...t, dueText: t.dueDate ?? '' }
        : { id: '', title: '', dueDate: null, dueText: '', assignedTo: state.meId, done: false, doneBy: null, doneAt: null },
    );

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) return notify('ناقص', 'اكتب المهمة.');
    const due = draft.dueText.trim();
    if (due && !isValidDateKey(due)) return notify('تاريخ غير صحيح', 'اكتب التاريخ بصيغة 2026-12-31 أو اتركه فارغاً.');
    const { dueText: _ignored, ...rest } = draft;
    dispatch({
      type: 'upsertTask',
      task: { ...rest, id: draft.id || newId(), title: draft.title.trim(), dueDate: due || null },
    });
    setDraft(null);
  };

  return (
    <Screen
      title="المهام والزيارات"
      subtitle="توزيع المسؤوليات بين الإخوة"
      action={<Button label="مهمة" icon="add" small onPress={() => open()} />}
    >
      <SectionTitle>دور الزيارة</SectionTitle>
      {visitor ? (
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <Row style={{ gap: space.md }}>
            <Avatar member={visitor} size={44} />
            <View style={{ flex: 1 }}>
              <Muted>هذا الأسبوع</Muted>
              <T style={{ fontWeight: '800', fontSize: 20 }}>
                {visitor.name}
                {visitor.id === state.meId ? ' (أنت)' : ''}
              </T>
            </View>
            {nextVisitor ? (
              <View style={{ alignItems: 'center' }}>
                <Muted style={{ fontSize: 12 }}>الأسبوع القادم</Muted>
                <T style={{ fontWeight: '600', textAlign: 'center' }}>{nextVisitor.name}</T>
              </View>
            ) : null}
          </Row>
        </Card>
      ) : (
        <Empty icon="people-outline" text="أضف الإخوة من صفحة العائلة لتوزيع الزيارات." />
      )}

      <SectionTitle>المهام</SectionTitle>
      <View style={[styles.chipWrap, { marginBottom: space.md }]}>
        <Chip label="المفتوحة" selected={filter === 'open'} onPress={() => setFilter('open')} />
        <Chip label="مهامي" selected={filter === 'mine'} onPress={() => setFilter('mine')} />
        <Chip label="المنجزة" selected={filter === 'done'} onPress={() => setFilter('done')} />
      </View>
      {tasks.length === 0 ? (
        <Empty icon="checkbox-outline" text={filter === 'done' ? 'لا توجد مهام منجزة.' : 'لا توجد مهام مفتوحة. 👏'} />
      ) : (
        tasks.map((t) => <TaskRow key={t.id} task={t} onEdit={() => open(t)} />)
      )}

      <Sheet
        visible={!!draft}
        title={draft?.id ? 'تعديل المهمة' : 'مهمة جديدة'}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm('حذف المهمة؟', draft.title, () => {
                  dispatch({ type: 'removeTask', id: draft.id });
                  setDraft(null);
                }, 'حذف')
            : undefined
        }
      >
        {draft ? (
          <>
            <Field label="المهمة" placeholder="مثال: صرف الأدوية من الصيدلية" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
            <MemberPicker
              label="مسندة إلى"
              members={siblings(state)}
              value={draft.assignedTo}
              onChange={(assignedTo) => setDraft({ ...draft, assignedTo })}
            />
            <View style={[styles.chipWrap, { marginBottom: space.sm }]}>
              <Chip label="بدون موعد" selected={!draft.dueText} onPress={() => setDraft({ ...draft, dueText: '' })} />
              {[0, 1, 7].map((d) => {
                const k = addDays(today, d);
                return (
                  <Chip
                    key={d}
                    label={d === 7 ? 'خلال أسبوع' : relativeDay(k)}
                    selected={draft.dueText === k}
                    onPress={() => setDraft({ ...draft, dueText: k })}
                  />
                );
              })}
            </View>
            <Field label="تاريخ الاستحقاق (اختياري)" placeholder="2026-12-31" value={draft.dueText} onChangeText={(dueText) => setDraft({ ...draft, dueText })} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

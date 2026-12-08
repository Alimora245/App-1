import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { helpers, isFamily, memberById, newId, useStore, visitorForWeek } from '../store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Empty,
  Field,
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
import { useUI } from '../prefs';
import { space } from '../theme';
import { Task, TaskKind } from '../types';
import { addDays, dateKey, isValidDateKey, weekStart } from '../dates';

export function TaskRow({ task, onEdit }: { task: Task; onEdit?: () => void }) {
  const { state, dispatch } = useStore();
  const { L, c, fmt } = useUI();
  const family = isFamily(state);
  const who = memberById(state, task.assignedTo);
  const doneBy = memberById(state, task.doneBy);
  const overdue = !task.done && task.dueDate !== null && task.dueDate < dateKey();
  return (
    <Card onPress={onEdit} style={task.done ? { opacity: 0.65 } : overdue ? { borderColor: c.warn } : undefined}>
      <Row style={{ gap: space.md }}>
        <Ionicons
          name={task.done ? 'checkmark-circle' : 'ellipse-outline'}
          size={28}
          color={task.done ? c.done : c.muted}
          onPress={() => dispatch({ type: 'toggleTask', id: task.id, by: state.meId })}
          accessibilityLabel={task.done ? L('إلغاء الإنجاز', 'Mark not done') : L('تم', 'Done')}
        />
        <View style={{ flex: 1 }}>
          <T style={[{ fontWeight: '600' }, task.done && { textDecorationLine: 'line-through' }]}>
            {task.kind === 'need' ? '🛒 ' : ''}
            {task.title}
          </T>
          <Row style={{ gap: space.sm, marginTop: 4, flexWrap: 'wrap' }}>
            {task.dueDate ? <Badge label={fmt.rel(task.dueDate)} tone={overdue ? 'warn' : 'muted'} /> : null}
            {task.done && task.doneAt ? (
              <Muted style={{ fontSize: 12, color: c.done }}>
                ✓ {family ? doneBy?.name ?? '' : ''} {fmt.stamp(task.doneAt)}
              </Muted>
            ) : null}
          </Row>
        </View>
        {family ? who ? <Avatar member={who} size={28} /> : <Muted style={{ fontSize: 12 }}>{L('غير مسندة', 'Unassigned')}</Muted> : null}
      </Row>
    </Card>
  );
}

type Draft = Task & { dueText: string };
type Filter = 'open' | 'mine' | 'need' | 'done';

export default function Tasks() {
  const { state, dispatch } = useStore();
  const { L, c } = useUI();
  const s = useStyles();
  const confirm = useConfirm();
  const family = isFamily(state);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<Filter>('open');

  const today = dateKey();
  const visitor = family ? visitorForWeek(state, today) : undefined;
  const nextVisitor = family ? visitorForWeek(state, addDays(weekStart(today), 7)) : undefined;

  const tasks = state.tasks
    .filter((t) => (filter === 'done' ? t.done : !t.done))
    .filter((t) => (filter === 'mine' ? t.assignedTo === state.meId : true))
    .filter((t) => (filter === 'need' ? t.kind === 'need' : true))
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));

  const open = (t?: Task, kind: TaskKind = filter === 'need' ? 'need' : 'task') =>
    setDraft(
      t
        ? { ...t, dueText: t.dueDate ?? '' }
        : { id: '', kind, title: '', dueDate: null, dueText: '', assignedTo: state.meId, done: false, doneBy: null, doneAt: null },
    );

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) return notify(L('ناقص', 'Missing'), L('اكتب العنوان.', 'Enter a title.'));
    const due = draft.dueText.trim();
    if (due && !isValidDateKey(due))
      return notify(L('تاريخ غير صحيح', 'Invalid date'), L('اكتب التاريخ بصيغة 2026-12-31 أو اتركه فارغاً.', 'Use 2026-12-31 or leave it empty.'));
    const { dueText: _ignored, ...task } = draft;
    dispatch({ type: 'upsertTask', task: { ...task, id: draft.id || newId(), title: draft.title.trim(), dueDate: due || null } });
    setDraft(null);
  };

  return (
    <Screen
      title={L('المهام', 'To-do')}
      subtitle={L('مهام وأشياء تحتاجها — مع تنبيه يوم الاستحقاق', 'Tasks and things you need — alert on the due day')}
      action={<Button label={L('جديد', 'New')} icon="add" small onPress={() => open()} />}
    >
      {family ? (
        <>
          <SectionTitle>{L('دور الزيارة', 'Visit turn')}</SectionTitle>
          {visitor ? (
            <Card style={{ backgroundColor: c.primarySoft, borderColor: c.primarySoft }}>
              <Row style={{ gap: space.md }}>
                <Avatar member={visitor} size={44} />
                <View style={{ flex: 1 }}>
                  <Muted>{L('هذا الأسبوع', 'This week')}</Muted>
                  <T style={{ fontWeight: '800', fontSize: 20 }}>
                    {visitor.name}
                    {visitor.id === state.meId ? L(' (أنت)', ' (you)') : ''}
                  </T>
                </View>
                {nextVisitor ? (
                  <View style={{ alignItems: 'center' }}>
                    <Muted style={{ fontSize: 12, textAlign: 'center' }}>{L('الأسبوع القادم', 'Next week')}</Muted>
                    <T style={{ fontWeight: '600', textAlign: 'center' }}>{nextVisitor.name}</T>
                  </View>
                ) : null}
              </Row>
            </Card>
          ) : (
            <Empty icon="people-outline" text={L('أضف الأشخاص من الإعدادات لتوزيع الزيارات.', 'Add people in Settings to share visits.')} />
          )}
        </>
      ) : null}

      <SectionTitle>{L('القائمة', 'List')}</SectionTitle>
      <View style={[s.chipWrap, { marginBottom: space.md }]}>
        <Chip label={L('المفتوحة', 'Open')} selected={filter === 'open'} onPress={() => setFilter('open')} />
        {family ? <Chip label={L('مهامي', 'Mine')} selected={filter === 'mine'} onPress={() => setFilter('mine')} /> : null}
        <Chip label={L('أشياء أحتاجها', 'Things I need')} icon="cart-outline" selected={filter === 'need'} onPress={() => setFilter('need')} />
        <Chip label={L('المنجزة', 'Done')} selected={filter === 'done'} onPress={() => setFilter('done')} />
      </View>
      {tasks.length === 0 ? (
        <Empty icon="checkbox-outline" text={filter === 'done' ? L('لا يوجد شيء منجز.', 'Nothing done yet.') : L('لا يوجد شيء هنا. 👏', 'Nothing here. 👏')} />
      ) : (
        tasks.map((t) => <TaskRow key={t.id} task={t} onEdit={() => open(t)} />)
      )}

      <Sheet
        visible={!!draft}
        title={draft?.id ? L('تعديل', 'Edit') : L('جديد', 'New')}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm(L('حذف؟', 'Delete?'), draft.title, () => {
                  dispatch({ type: 'removeTask', id: draft.id });
                  setDraft(null);
                }, L('حذف', 'Delete'))
            : undefined
        }
      >
        {draft ? (
          <>
            <Segmented
              value={draft.kind}
              options={[
                { value: 'task', label: L('مهمة', 'Task'), icon: 'checkbox-outline' },
                { value: 'need', label: L('شيء أحتاجه', 'Something I need'), icon: 'cart-outline' },
              ]}
              onChange={(kind) => setDraft({ ...draft, kind })}
            />
            <Field
              label={L('العنوان', 'Title')}
              placeholder={draft.kind === 'need' ? L('مثال: آلة حاسبة للاختبار', 'e.g. calculator for the exam') : L('مثال: صرف الأدوية من الصيدلية', 'e.g. pick up prescription')}
              value={draft.title}
              onChangeText={(title) => setDraft({ ...draft, title })}
            />
            {family ? (
              <MemberPicker
                label={L('مسندة إلى', 'Assigned to')}
                members={helpers(state)}
                value={draft.assignedTo}
                onChange={(assignedTo) => setDraft({ ...draft, assignedTo })}
              />
            ) : null}
            <T style={s.label}>{L('متى؟', 'When?')}</T>
            <View style={[s.chipWrap, { marginBottom: space.sm }]}>
              <Chip label={L('بدون موعد', 'No date')} selected={!draft.dueText} onPress={() => setDraft({ ...draft, dueText: '' })} />
              {[0, 1, 7].map((d) => {
                const k = addDays(today, d);
                return (
                  <Chip
                    key={d}
                    label={d === 7 ? L('خلال أسبوع', 'In a week') : L(d === 0 ? 'اليوم' : 'غداً', d === 0 ? 'Today' : 'Tomorrow')}
                    selected={draft.dueText === k}
                    onPress={() => setDraft({ ...draft, dueText: k })}
                  />
                );
              })}
            </View>
            <Field label={L('التاريخ (اختياري)', 'Date (optional)')} placeholder="2026-12-31" value={draft.dueText} onChangeText={(dueText) => setDraft({ ...draft, dueText })} />
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

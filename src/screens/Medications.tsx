import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DoseSlot, doseSlotsFor, isFamily, memberById, newId, useStore } from '../store';
import {
  Badge,
  Button,
  Card,
  Chip,
  Empty,
  Field,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  T,
  notify,
  useConfirm,
  useStyles,
} from '../ui';
import { useUI } from '../prefs';
import { space } from '../theme';
import { Medication } from '../types';
import { addDays, dateKey, normalizeTime, nowTime } from '../dates';

/** One scheduled dose with a one-tap confirmation that records who gave it and when. */
export function DoseRow({ slot, date }: { slot: DoseSlot; date: string }) {
  const { state, dispatch } = useStore();
  const { L, c, fmt } = useUI();
  const confirm = useConfirm();
  const family = isFamily(state);
  const giver = memberById(state, slot.log?.givenBy);
  const late = date === dateKey() && !slot.log && slot.time < nowTime();

  const give = () =>
    dispatch({
      type: 'giveDose',
      log: { id: newId(), medId: slot.med.id, date, time: slot.time, givenBy: state.meId, givenAt: new Date().toISOString() },
    });
  const undo = () =>
    confirm(L('إلغاء التأكيد؟', 'Undo confirmation?'), `${slot.med.name} — ${fmt.time(slot.time)}`, () =>
      dispatch({ type: 'undoDose', medId: slot.med.id, date, time: slot.time }),
    );

  const doneText = family
    ? L(`✓ أعطاها ${giver?.name ?? ''}`, `✓ Given by ${giver?.name ?? ''}`)
    : L('✓ أُخذت', '✓ Taken');

  return (
    <Card
      style={
        slot.log ? { backgroundColor: c.doneSoft, borderColor: c.doneSoft } : late ? { borderColor: c.warn } : undefined
      }
    >
      <Row style={{ gap: space.md }}>
        <View style={{ alignItems: 'center', width: 72 }}>
          <T style={{ fontWeight: '800', textAlign: 'center' }}>{fmt.time(slot.time)}</T>
          {late ? <Badge label={L('متأخرة', 'Late')} tone="warn" /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '700' }}>{slot.med.name}</T>
          {slot.med.dose ? <Muted>{slot.med.dose}</Muted> : null}
          {slot.log ? (
            <Muted style={{ color: c.done, marginTop: 2 }}>
              {doneText} — {fmt.stamp(slot.log.givenAt)}
            </Muted>
          ) : null}
        </View>
        {slot.log ? (
          <Button label={L('تراجع', 'Undo')} kind="ghost" small onPress={undo} />
        ) : (
          <Button label={family ? L('أُعطيت', 'Given') : L('أخذتها', 'Taken')} icon="checkmark" small onPress={give} />
        )}
      </Row>
    </Card>
  );
}

interface Draft {
  id: string;
  name: string;
  dose: string;
  times: string[];
  newTime: string;
  notes: string;
  active: boolean;
}

const blank: Draft = { id: '', name: '', dose: '', times: [], newTime: '', notes: '', active: true };
const QUICK_TIMES = ['08:00', '14:00', '20:00', '22:00'];

export default function Medications() {
  const { state, dispatch } = useStore();
  const { L, c, fmt, rtl } = useUI();
  const s = useStyles();
  const confirm = useConfirm();
  const [date, setDate] = useState(dateKey());
  const [draft, setDraft] = useState<Draft | null>(null);

  const slots = doseSlotsFor(state, date);
  const given = slots.filter((x) => x.log).length;

  const open = (m?: Medication) => setDraft(m ? { ...m, newTime: '' } : { ...blank });

  const addTime = (raw: string) => {
    if (!draft) return;
    const t = normalizeTime(raw);
    if (!t) return notify(L('وقت غير صحيح', 'Invalid time'), L('اكتب الوقت بصيغة 24 ساعة، مثل 08:00 أو 21:30.', 'Use 24-hour time, like 08:00 or 21:30.'));
    if (draft.times.includes(t)) return setDraft({ ...draft, newTime: '' });
    setDraft({ ...draft, times: [...draft.times, t].sort(), newTime: '' });
  };

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return notify(L('ناقص', 'Missing'), L('اكتب اسم الدواء.', 'Enter the medicine name.'));
    if (draft.times.length === 0) return notify(L('ناقص', 'Missing'), L('أضف وقتاً واحداً على الأقل.', 'Add at least one time.'));
    dispatch({
      type: 'upsertMedication',
      med: {
        id: draft.id || newId(),
        name: draft.name.trim(),
        dose: draft.dose.trim(),
        times: draft.times,
        notes: draft.notes.trim(),
        active: draft.active,
      },
    });
    setDraft(null);
  };

  return (
    <Screen
      title={L('الأدوية', 'Medicines')}
      subtitle={
        slots.length
          ? L(`${fmt.rel(date)}: ${given} من ${slots.length} جرعات`, `${fmt.rel(date)}: ${given} of ${slots.length} doses`)
          : L('جدول الأدوية اليومي مع تنبيه في كل موعد', 'Daily schedule with an alert at each time')
      }
      action={<Button label={L('دواء', 'Add')} icon="add" small onPress={() => open()} />}
    >
      <Row style={{ gap: space.sm, marginTop: space.sm }}>
        <Button
          label={L('السابق', 'Previous')}
          kind="secondary"
          small
          icon={rtl ? 'chevron-forward' : 'chevron-back'}
          onPress={() => setDate(addDays(date, -1))}
        />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T style={{ fontWeight: '700', textAlign: 'center' }}>{fmt.rel(date)}</T>
        </View>
        <Button
          label={L('التالي', 'Next')}
          kind="secondary"
          small
          icon={rtl ? 'chevron-back' : 'chevron-forward'}
          disabled={date >= dateKey()}
          onPress={() => setDate(addDays(date, 1))}
        />
      </Row>

      <SectionTitle>{L('الجرعات', 'Doses')}</SectionTitle>
      {slots.length === 0 ? (
        <Empty icon="medkit-outline" text={L('لا توجد أدوية بعد. أضف أول دواء من الزر في الأعلى.', 'No medicines yet. Add one with the button above.')} />
      ) : (
        slots.map((x) => <DoseRow key={`${x.med.id}-${x.time}`} slot={x} date={date} />)
      )}

      {state.medications.length > 0 ? <SectionTitle>{L('قائمة الأدوية', 'All medicines')}</SectionTitle> : null}
      {state.medications.map((m) => (
        <Card key={m.id} onPress={() => open(m)} style={!m.active ? { opacity: 0.6 } : undefined}>
          <Row style={{ gap: space.sm }}>
            <Ionicons name="medical-outline" size={20} color={c.primary} />
            <T style={{ flex: 1, fontWeight: '700' }}>{m.name}</T>
            {!m.active ? <Badge label={L('موقوف', 'Paused')} /> : null}
          </Row>
          <Muted style={{ marginTop: 4 }}>
            {[m.dose, m.times.map(fmt.time).join(' · ')].filter(Boolean).join(' — ')}
          </Muted>
          {m.notes ? <Muted style={{ marginTop: 4 }}>📝 {m.notes}</Muted> : null}
        </Card>
      ))}

      <Sheet
        visible={!!draft}
        title={draft?.id ? L('تعديل الدواء', 'Edit medicine') : L('دواء جديد', 'New medicine')}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm(L('حذف الدواء؟', 'Delete medicine?'), L('سيُحذف الدواء وسجل جرعاته.', 'The medicine and its dose history will be deleted.'), () => {
                  dispatch({ type: 'removeMedication', id: draft.id });
                  setDraft(null);
                }, L('حذف', 'Delete'))
            : undefined
        }
      >
        {draft ? (
          <>
            <Field label={L('اسم الدواء', 'Medicine name')} placeholder={L('مثال: جلوكوفاج 500', 'e.g. Metformin 500')} value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
            <Field label={L('الجرعة', 'Dose')} placeholder={L('مثال: حبة بعد الأكل', 'e.g. 1 tablet after food')} value={draft.dose} onChangeText={(dose) => setDraft({ ...draft, dose })} />

            <T style={s.label}>{L('أوقات الجرعات (تنبيه في كل وقت)', 'Dose times (alert at each)')}</T>
            <View style={[s.chipWrap, { marginBottom: space.sm }]}>
              {draft.times.map((t) => (
                <Chip key={t} label={`${fmt.time(t)}  ✕`} selected onPress={() => setDraft({ ...draft, times: draft.times.filter((x) => x !== t) })} />
              ))}
              {QUICK_TIMES.filter((t) => !draft.times.includes(t)).map((t) => (
                <Chip key={t} label={`+ ${fmt.time(t)}`} onPress={() => addTime(t)} />
              ))}
            </View>
            <Row style={{ gap: space.sm, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Field
                  label={L('وقت آخر', 'Other time')}
                  placeholder="13:30"
                  value={draft.newTime}
                  onChangeText={(newTime) => setDraft({ ...draft, newTime })}
                  onSubmitEditing={() => addTime(draft.newTime)}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              <Button label={L('أضف', 'Add')} kind="secondary" small style={{ marginTop: 26 }} onPress={() => addTime(draft.newTime)} />
            </Row>

            <Field label={L('ملاحظات', 'Notes')} multiline value={draft.notes} onChangeText={(notes) => setDraft({ ...draft, notes })} />
            <View style={s.chipWrap}>
              <Chip label={L('مستمر', 'Active')} selected={draft.active} onPress={() => setDraft({ ...draft, active: true })} />
              <Chip label={L('موقوف', 'Paused')} selected={!draft.active} onPress={() => setDraft({ ...draft, active: false })} />
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

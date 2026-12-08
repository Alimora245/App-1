import React, { useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DoseSlot, doseSlotsFor, memberById, newId, useStore } from '../store';
import {
  Badge,
  Button,
  Card,
  Chip,
  confirm,
  Empty,
  Field,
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
import { Medication } from '../types';
import { addDays, dateKey, formatTime, formatTimestamp, normalizeTime, nowTime, relativeDay } from '../dates';

/** One scheduled dose with a one-tap confirmation that records who gave it. */
export function DoseRow({ slot, date }: { slot: DoseSlot; date: string }) {
  const { state, dispatch } = useStore();
  const giver = memberById(state, slot.log?.givenBy);
  const isToday = date === dateKey();
  const late = isToday && !slot.log && slot.time < nowTime();

  const give = () => {
    if (!state.meId) return notify('من أنت؟', 'اختر اسمك من صفحة العائلة أولاً.');
    dispatch({
      type: 'giveDose',
      log: { id: newId(), medId: slot.med.id, date, time: slot.time, givenBy: state.meId, givenAt: new Date().toISOString() },
    });
  };
  const undo = () =>
    confirm('إلغاء التأكيد؟', `${slot.med.name} — ${formatTime(slot.time)}`, () =>
      dispatch({ type: 'undoDose', medId: slot.med.id, date, time: slot.time }),
    );

  return (
    <Card
      style={
        slot.log
          ? { backgroundColor: colors.doneSoft, borderColor: colors.doneSoft }
          : late
            ? { borderColor: colors.warn }
            : undefined
      }
    >
      <Row style={{ gap: space.md }}>
        <View style={{ alignItems: 'center', width: 64 }}>
          <T style={{ fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{formatTime(slot.time)}</T>
          {late ? <Badge label="متأخرة" tone="warn" /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '700' }}>{slot.med.name}</T>
          {slot.med.dose ? <Muted>{slot.med.dose}</Muted> : null}
          {slot.log ? (
            <Muted style={{ color: colors.done, marginTop: 2 }}>
              ✓ أعطاها {giver?.name ?? 'أحد الإخوة'} — {formatTimestamp(slot.log.givenAt)}
            </Muted>
          ) : null}
        </View>
        {slot.log ? (
          <Button label="تراجع" kind="ghost" small onPress={undo} />
        ) : (
          <Button label="أُعطيت" icon="checkmark" small onPress={give} />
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
  const [date, setDate] = useState(dateKey());
  const [draft, setDraft] = useState<Draft | null>(null);

  const slots = doseSlotsFor(state, date);
  const given = slots.filter((s) => s.log).length;

  const open = (m?: Medication) =>
    setDraft(m ? { ...m, newTime: '' } : { ...blank });

  const addTime = (raw: string) => {
    if (!draft) return;
    const t = normalizeTime(raw);
    if (!t) return notify('وقت غير صحيح', 'اكتب الوقت بصيغة 24 ساعة، مثل 08:00 أو 21:30.');
    if (draft.times.includes(t)) return setDraft({ ...draft, newTime: '' });
    setDraft({ ...draft, times: [...draft.times, t].sort(), newTime: '' });
  };

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return notify('ناقص', 'اكتب اسم الدواء.');
    if (draft.times.length === 0) return notify('ناقص', 'أضف وقتاً واحداً على الأقل للجرعة.');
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
      title="الأدوية"
      subtitle={slots.length ? `${relativeDay(date)}: ${given} من ${slots.length} جرعات أُعطيت` : 'جدول الأدوية اليومي'}
      action={<Button label="دواء" icon="add" small onPress={() => open()} />}
    >
      <Row style={{ gap: space.sm, marginTop: space.sm }}>
        <Button label="اليوم السابق" kind="secondary" small icon="chevron-forward" onPress={() => setDate(addDays(date, -1))} />
        <View style={{ flex: 1, alignItems: 'center' }}>
          <T style={{ fontWeight: '700' }}>{relativeDay(date)}</T>
        </View>
        <Button
          label="التالي"
          kind="secondary"
          small
          icon="chevron-back"
          disabled={date >= dateKey()}
          onPress={() => setDate(addDays(date, 1))}
        />
      </Row>

      <SectionTitle>الجرعات</SectionTitle>
      {slots.length === 0 ? (
        <Empty icon="medkit-outline" text="لا توجد أدوية بعد. أضف أول دواء بزر «دواء» في الأعلى." />
      ) : (
        slots.map((s) => <DoseRow key={`${s.med.id}-${s.time}`} slot={s} date={date} />)
      )}

      {state.medications.length > 0 ? <SectionTitle>قائمة الأدوية</SectionTitle> : null}
      {state.medications.map((m) => (
        <Card key={m.id} onPress={() => open(m)} style={!m.active ? { opacity: 0.6 } : undefined}>
          <Row style={{ gap: space.sm }}>
            <Ionicons name="medical-outline" size={20} color={colors.primary} />
            <T style={{ flex: 1, fontWeight: '700' }}>{m.name}</T>
            {!m.active ? <Badge label="موقوف" /> : null}
          </Row>
          <Muted style={{ marginTop: 4 }}>
            {[m.dose, m.times.map(formatTime).join(' · ')].filter(Boolean).join(' — ')}
          </Muted>
          {m.notes ? <Muted style={{ marginTop: 4 }}>📝 {m.notes}</Muted> : null}
        </Card>
      ))}

      <Sheet
        visible={!!draft}
        title={draft?.id ? 'تعديل الدواء' : 'دواء جديد'}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm('حذف الدواء؟', 'سيُحذف الدواء وسجل جرعاته.', () => {
                  dispatch({ type: 'removeMedication', id: draft.id });
                  setDraft(null);
                }, 'حذف')
            : undefined
        }
      >
        {draft ? (
          <>
            <Field label="اسم الدواء" placeholder="مثال: جلوكوفاج 500" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} />
            <Field label="الجرعة" placeholder="مثال: حبة واحدة بعد الأكل" value={draft.dose} onChangeText={(dose) => setDraft({ ...draft, dose })} />

            <T style={styles.label}>أوقات الجرعات</T>
            <View style={[styles.chipWrap, { marginBottom: space.sm }]}>
              {draft.times.map((t) => (
                <Chip
                  key={t}
                  label={`${formatTime(t)}  ✕`}
                  selected
                  onPress={() => setDraft({ ...draft, times: draft.times.filter((x) => x !== t) })}
                />
              ))}
              {QUICK_TIMES.filter((t) => !draft.times.includes(t)).map((t) => (
                <Chip key={t} label={`+ ${formatTime(t)}`} onPress={() => addTime(t)} />
              ))}
            </View>
            <Row style={{ gap: space.sm, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Field
                  label="وقت آخر"
                  placeholder="مثال 13:30"
                  value={draft.newTime}
                  onChangeText={(newTime) => setDraft({ ...draft, newTime })}
                  onSubmitEditing={() => addTime(draft.newTime)}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              <Button label="أضف" kind="secondary" small style={{ marginTop: 26 }} onPress={() => addTime(draft.newTime)} />
            </Row>

            <Field label="ملاحظات" multiline value={draft.notes} onChangeText={(notes) => setDraft({ ...draft, notes })} />
            <View style={styles.chipWrap}>
              <Chip label="مستمر" selected={draft.active} onPress={() => setDraft({ ...draft, active: true })} />
              <Chip label="موقوف" selected={!draft.active} onPress={() => setDraft({ ...draft, active: false })} />
            </View>
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

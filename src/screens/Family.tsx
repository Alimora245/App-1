import React, { useState } from 'react';
import { View } from 'react-native';
import { MEMBER_COLORS, memberById, newId, parents, siblings, useStore, visitorForWeek } from '../store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  confirm,
  Field,
  IconButton,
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
import { Member, MemberRole } from '../types';
import { addDays, dateKey, formatDate, weekStart } from '../dates';

export default function Family({ onClose }: { onClose: () => void }) {
  const { state, dispatch, resetAll } = useStore();
  const [editing, setEditing] = useState<Member | null>(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState<MemberRole>('sibling');

  const open = (m: Member | null, r: MemberRole = 'sibling') => {
    setEditing(m ?? { id: '', name: '', role: r, color: '' });
    setName(m?.name ?? '');
    setRole(m?.role ?? r);
  };

  const save = () => {
    if (!editing) return;
    if (!name.trim()) return notify('ناقص', 'اكتب الاسم.');
    const color =
      editing.color ||
      (role === 'parent' ? '#8D6E63' : MEMBER_COLORS[siblings(state).length % MEMBER_COLORS.length]);
    dispatch({
      type: 'upsertMember',
      member: { id: editing.id || newId(), name: name.trim(), role, color },
    });
    setEditing(null);
  };

  const order = state.visitOrder.map((id) => memberById(state, id)).filter(Boolean) as Member[];
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = order.map((m) => m.id);
    [next[i], next[j]] = [next[j], next[i]];
    dispatch({ type: 'setVisitOrder', order: next });
  };

  const thisWeek = weekStart(dateKey());

  return (
    <Screen
      title="العائلة"
      subtitle="الإخوة، ومن نرعاه، وترتيب الزيارات"
      action={<IconButton icon="close" label="رجوع" color={colors.muted} onPress={onClose} />}
    >
      <SectionTitle>من نرعاه</SectionTitle>
      {parents(state).map((m) => (
        <Card key={m.id} onPress={() => open(m)}>
          <Row style={{ gap: space.md }}>
            <Avatar member={m} />
            <T style={{ flex: 1, fontWeight: '600' }}>{m.name}</T>
            <Muted>تعديل</Muted>
          </Row>
        </Card>
      ))}
      <Button label="إضافة والد/والدة" kind="ghost" icon="add" small onPress={() => open(null, 'parent')} />

      <SectionTitle
        action={<Button label="إضافة" icon="person-add-outline" small kind="secondary" onPress={() => open(null)} />}
      >
        الإخوة والأخوات
      </SectionTitle>
      {siblings(state).map((m) => (
        <Card key={m.id} onPress={() => open(m)}>
          <Row style={{ gap: space.md }}>
            <Avatar member={m} />
            <T style={{ flex: 1, fontWeight: '600' }}>{m.name}</T>
            {state.meId === m.id ? <Badge label="أنا" tone="primary" /> : null}
          </Row>
        </Card>
      ))}

      <SectionTitle>من يستخدم هذا الجهاز؟</SectionTitle>
      <View style={styles.chipWrap}>
        {siblings(state).map((m) => (
          <Chip
            key={m.id}
            label={m.name}
            color={m.color}
            selected={state.meId === m.id}
            onPress={() => dispatch({ type: 'setMe', id: m.id })}
          />
        ))}
      </View>

      <SectionTitle>ترتيب الزيارات الأسبوعية</SectionTitle>
      <Muted style={{ marginBottom: space.sm }}>
        كل أسبوع (من السبت إلى الجمعة) يكون الدور على شخص حسب هذا الترتيب. عند تغيير الترتيب يبدأ الأول في القائمة من هذا الأسبوع.
      </Muted>
      {order.map((m, i) => (
        <Card key={m.id} style={{ paddingVertical: space.sm }}>
          <Row style={{ gap: space.md }}>
            <T style={{ width: 20, color: colors.muted }}>{i + 1}</T>
            <Avatar member={m} size={28} />
            <T style={{ flex: 1 }}>{m.name}</T>
            <IconButton icon="arrow-up" label="أعلى" onPress={() => move(i, -1)} />
            <IconButton icon="arrow-down" label="أسفل" onPress={() => move(i, 1)} />
          </Row>
        </Card>
      ))}
      {order.length > 0 ? (
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          {[0, 1, 2, 3].map((w) => {
            const ws = addDays(thisWeek, w * 7);
            const v = visitorForWeek(state, ws);
            return (
              <Row key={w} style={{ marginVertical: 3 }}>
                <T style={{ flex: 1 }}>{w === 0 ? 'هذا الأسبوع' : `أسبوع ${formatDate(ws, false)}`}</T>
                <T style={{ fontWeight: '700', color: v?.color }}>{v?.name}</T>
              </Row>
            );
          })}
        </Card>
      ) : null}

      <SectionTitle>البيانات</SectionTitle>
      <Muted style={{ marginBottom: space.sm }}>
        البيانات محفوظة على هذا الجهاز حالياً. المزامنة بين أجهزة الإخوة تأتي في التحديث القادم.
      </Muted>
      <Button
        label="مسح كل البيانات"
        kind="danger"
        icon="trash-outline"
        onPress={() =>
          confirm('مسح كل البيانات؟', 'سيتم حذف كل الأدوية والمواعيد والتحاليل والمهام من هذا الجهاز ولا يمكن التراجع.', () => {
            resetAll();
            onClose();
          }, 'مسح')
        }
      />

      <Sheet
        visible={!!editing}
        title={editing?.id ? 'تعديل' : 'إضافة فرد'}
        onClose={() => setEditing(null)}
        onSave={save}
        onDelete={
          editing?.id
            ? () =>
                confirm('حذف هذا الفرد؟', 'ستُلغى المهام والمواعيد المسندة إليه.', () => {
                  dispatch({ type: 'removeMember', id: editing.id });
                  setEditing(null);
                }, 'حذف')
            : undefined
        }
      >
        <Field label="الاسم" value={name} onChangeText={setName} autoFocus />
        <T style={styles.label}>الصفة</T>
        <View style={styles.chipWrap}>
          <Chip label="أخ / أخت" selected={role === 'sibling'} onPress={() => setRole('sibling')} />
          <Chip label="والد / والدة" selected={role === 'parent'} onPress={() => setRole('parent')} />
        </View>
      </Sheet>
    </Screen>
  );
}

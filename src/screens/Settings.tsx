import React, { useState } from 'react';
import { View } from 'react-native';
import { caredFor, helpers, isFamily, memberById, newId, useStore, visitorForWeek } from '../store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Field,
  IconButton,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Segmented,
  Sheet,
  T,
  Toggle,
  notify,
  useConfirm,
  useStyles,
} from '../ui';
import { useUI } from '../prefs';
import { CARE_COLOR, MEMBER_COLORS, space } from '../theme';
import { Member, MemberRole } from '../types';
import { addDays, dateKey, weekStart } from '../dates';
import { ensurePermission, notificationsSupported, sendTest } from '../notifications';

export default function Settings({ onClose }: { onClose: () => void }) {
  const { state, dispatch, resetAll } = useStore();
  const { L, c, lang, fmt } = useUI();
  const s = useStyles();
  const confirm = useConfirm();
  const family = isFamily(state);
  const [editing, setEditing] = useState<Member | null>(null);

  const open = (m: Member | null, role: MemberRole = 'member') =>
    setEditing(m ?? { id: '', name: '', role, color: '' });

  const saveMember = () => {
    if (!editing) return;
    if (!editing.name.trim()) return notify(L('ناقص', 'Missing'), L('اكتب الاسم.', 'Enter a name.'));
    const color =
      editing.color || (editing.role === 'care' ? CARE_COLOR : MEMBER_COLORS[helpers(state).length % MEMBER_COLORS.length]);
    dispatch({ type: 'upsertMember', member: { ...editing, id: editing.id || newId(), name: editing.name.trim(), color } });
    setEditing(null);
  };

  const order = state.visitOrder.map((id) => memberById(state, id)).filter(Boolean) as Member[];
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = order.map((m) => m.id);
    [next[i], next[j]] = [next[j], next[i]];
    dispatch({ type: 'setVisitOrder', order: next });
  };

  const toggleNotifications = async (on: boolean) => {
    if (on && notificationsSupported && !(await ensurePermission())) {
      notify(
        L('التنبيهات مغلقة', 'Notifications are off'),
        L('افتح إعدادات الهاتف واسمح للتطبيق بإرسال التنبيهات.', 'Open your phone settings and allow notifications for this app.'),
      );
      return;
    }
    dispatch({ type: 'settings', patch: { notifications: on } });
  };

  const test = async () => {
    const ok = await sendTest(lang);
    notify(
      ok ? L('تم الإرسال', 'Sent') : L('لم يتم', 'Not sent'),
      ok
        ? L('سيصلك تنبيه تجريبي خلال ثوانٍ.', 'A test notification will arrive in a few seconds.')
        : L('اسمح بالتنبيهات من إعدادات الهاتف.', 'Allow notifications in your phone settings.'),
    );
  };

  const thisWeek = weekStart(dateKey());

  return (
    <Screen
      title={L('الإعدادات', 'Settings')}
      action={<IconButton icon="close" label={L('رجوع', 'Back')} color={c.muted} onPress={onClose} />}
    >
      <SectionTitle>{L('المظهر', 'Appearance')}</SectionTitle>
      <Card>
        <Segmented
          label={L('اللغة', 'Language')}
          value={state.settings.lang ?? 'system'}
          options={[
            { value: 'system', label: L('لغة الهاتف', 'Phone language') },
            { value: 'ar', label: 'العربية' },
            { value: 'en', label: 'English' },
          ]}
          onChange={(v) => dispatch({ type: 'settings', patch: { lang: v === 'system' ? null : v } })}
        />
        <Segmented
          label={L('الوضع', 'Theme')}
          value={state.settings.theme}
          options={[
            { value: 'system', label: L('تلقائي', 'Auto'), icon: 'phone-portrait-outline' },
            { value: 'light', label: L('فاتح', 'Light'), icon: 'sunny-outline' },
            { value: 'dark', label: L('داكن', 'Dark'), icon: 'moon-outline' },
          ]}
          onChange={(theme) => dispatch({ type: 'settings', patch: { theme } })}
        />
      </Card>

      <SectionTitle>{L('التنبيهات', 'Notifications')}</SectionTitle>
      <Card>
        <Row style={{ gap: space.md }}>
          <View style={{ flex: 1 }}>
            <T style={{ fontWeight: '600' }}>{L('تنبيهات على الهاتف', 'Phone notifications')}</T>
            <Muted>
              {L(
                'في وقت كل جرعة، وقبل المواعيد والاختبارات، وصباح يوم المهمة.',
                'At each dose time, before appointments and exams, and on the morning a task is due.',
              )}
            </Muted>
          </View>
          <Toggle value={state.settings.notifications} onChange={toggleNotifications} label={L("التنبيهات", "Notifications")} />
        </Row>
        {notificationsSupported ? (
          <Button label={L('أرسل تنبيهاً تجريبياً', 'Send a test notification')} kind="secondary" small icon="notifications-outline" onPress={test} style={{ marginTop: space.md }} />
        ) : (
          <Muted style={{ marginTop: space.sm }}>{L('التنبيهات تعمل على الهاتف فقط، وليس في المتصفح.', 'Notifications work on the phone app, not in the browser.')}</Muted>
        )}
      </Card>

      <SectionTitle>{L('الاستخدام', 'Use')}</SectionTitle>
      <Card>
        <Segmented
          value={state.mode ?? 'personal'}
          options={[
            { value: 'personal', label: L('لي أنا', 'Just me'), icon: 'person-outline' },
            { value: 'family', label: L('نرعى شخصاً معاً', 'Caring together'), icon: 'people-outline' },
          ]}
          onChange={(mode) => dispatch({ type: 'setMode', mode })}
        />
        {state.meId ? (
          <Row style={{ gap: space.md }}>
            <Avatar member={memberById(state, state.meId)} />
            <T style={{ flex: 1 }}>{memberById(state, state.meId)?.name}</T>
            <Button label={L('تعديل اسمي', 'Edit my name')} kind="ghost" small onPress={() => open(memberById(state, state.meId) ?? null)} />
          </Row>
        ) : null}
      </Card>

      {family ? (
        <>
          <SectionTitle
            action={<Button label={L('إضافة', 'Add')} icon="add" small kind="secondary" onPress={() => open(null, 'care')} />}
          >
            {L('من نرعاه', 'Cared for')}
          </SectionTitle>
          {caredFor(state).map((m) => (
            <Card key={m.id} onPress={() => open(m)}>
              <Row style={{ gap: space.md }}>
                <Avatar member={m} />
                <T style={{ flex: 1, fontWeight: '600' }}>{m.name}</T>
              </Row>
            </Card>
          ))}

          <SectionTitle
            action={<Button label={L('إضافة', 'Add')} icon="person-add-outline" small kind="secondary" onPress={() => open(null)} />}
          >
            {L('المشاركون في الرعاية', 'Caregivers')}
          </SectionTitle>
          {helpers(state).map((m) => (
            <Card key={m.id} onPress={() => open(m)}>
              <Row style={{ gap: space.md }}>
                <Avatar member={m} />
                <T style={{ flex: 1, fontWeight: '600' }}>{m.name}</T>
                {state.meId === m.id ? <Badge label={L('أنا', 'Me')} tone="primary" /> : null}
              </Row>
            </Card>
          ))}
          <T style={[s.label, { marginTop: space.sm }]}>{L('من يستخدم هذا الهاتف؟', 'Who uses this phone?')}</T>
          <View style={s.chipWrap}>
            {helpers(state).map((m) => (
              <Chip key={m.id} label={m.name} color={m.color} selected={state.meId === m.id} onPress={() => dispatch({ type: 'setMe', id: m.id })} />
            ))}
          </View>

          <SectionTitle>{L('ترتيب الزيارات الأسبوعية', 'Weekly visit order')}</SectionTitle>
          <Muted style={{ marginBottom: space.sm }}>
            {L(
              'كل أسبوع (السبت إلى الجمعة) يكون الدور على شخص. عند تغيير الترتيب يبدأ الأول من هذا الأسبوع.',
              'Each week (Saturday to Friday) it is one person’s turn. After reordering, the first person starts this week.',
            )}
          </Muted>
          {order.map((m, i) => (
            <Card key={m.id} style={{ paddingVertical: space.sm }}>
              <Row style={{ gap: space.md }}>
                <T style={{ width: 20, color: c.muted }}>{i + 1}</T>
                <Avatar member={m} size={28} />
                <T style={{ flex: 1 }}>{m.name}</T>
                <IconButton icon="arrow-up" label={L('أعلى', 'Up')} onPress={() => move(i, -1)} />
                <IconButton icon="arrow-down" label={L('أسفل', 'Down')} onPress={() => move(i, 1)} />
              </Row>
            </Card>
          ))}
          {order.length > 0 ? (
            <Card style={{ backgroundColor: c.primarySoft, borderColor: c.primarySoft }}>
              {[0, 1, 2, 3].map((w) => {
                const ws = addDays(thisWeek, w * 7);
                const v = visitorForWeek(state, ws);
                return (
                  <Row key={w} style={{ marginVertical: 3 }}>
                    <T style={{ flex: 1 }}>{w === 0 ? L('هذا الأسبوع', 'This week') : L(`أسبوع ${fmt.date(ws, false)}`, `Week of ${fmt.date(ws, false)}`)}</T>
                    <T style={{ fontWeight: '700', color: v?.color }}>{v?.name}</T>
                  </Row>
                );
              })}
            </Card>
          ) : null}
        </>
      ) : null}

      <SectionTitle>{L('البيانات', 'Data')}</SectionTitle>
      <Muted style={{ marginBottom: space.sm }}>
        {L(
          'البيانات محفوظة على هذا الهاتف فقط حالياً. المزامنة بين أجهزة العائلة تأتي في تحديث قادم.',
          'Data is saved on this phone only for now. Syncing between family phones comes in a later update.',
        )}
      </Muted>
      <Button
        label={L('مسح كل البيانات', 'Erase all data')}
        kind="danger"
        icon="trash-outline"
        onPress={() =>
          confirm(
            L('مسح كل البيانات؟', 'Erase all data?'),
            L('سيُحذف كل شيء من هذا الهاتف ولا يمكن التراجع.', 'Everything on this phone will be deleted. This cannot be undone.'),
            () => {
              resetAll();
              onClose();
            },
            L('مسح', 'Erase'),
          )
        }
      />

      <Sheet
        visible={!!editing}
        title={editing?.id ? L('تعديل', 'Edit') : L('إضافة شخص', 'Add person')}
        onClose={() => setEditing(null)}
        onSave={saveMember}
        onDelete={
          editing?.id && editing.id !== state.meId
            ? () =>
                confirm(L('حذف هذا الشخص؟', 'Remove this person?'), L('ستُلغى المهام والمواعيد المسندة إليه.', 'Their assigned tasks and events will be unassigned.'), () => {
                  dispatch({ type: 'removeMember', id: editing.id });
                  setEditing(null);
                }, L('حذف', 'Remove'))
            : undefined
        }
      >
        {editing ? (
          <>
            <Field label={L('الاسم', 'Name')} value={editing.name} onChangeText={(name) => setEditing({ ...editing, name })} autoFocus />
            {family && editing.id !== state.meId ? (
              <Segmented
                label={L('الصفة', 'Role')}
                value={editing.role}
                options={[
                  { value: 'member', label: L('يشارك في الرعاية', 'Caregiver') },
                  { value: 'care', label: L('نرعاه', 'Cared for') },
                ]}
                onChange={(role) => setEditing({ ...editing, role })}
              />
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

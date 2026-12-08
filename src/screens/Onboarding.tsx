import React, { useState } from 'react';
import { View } from 'react-native';
import { newId, useStore } from '../store';
import { Button, Card, Field, IconButton, Muted, Row, Screen, Segmented, T, notify, useStyles } from '../ui';
import { useUI } from '../prefs';
import { CARE_COLOR, MEMBER_COLORS, space } from '../theme';
import { Member, Mode } from '../types';
import { ensurePermission } from '../notifications';

/** First run: language, who the app is for, and the people involved. */
export default function Onboarding() {
  const { state, dispatch } = useStore();
  const { L, lang, c } = useUI();
  const s = useStyles();
  const [mode, setMode] = useState<Mode>('personal');
  const [myName, setMyName] = useState('');
  const [careName, setCareName] = useState('');
  const [others, setOthers] = useState<string[]>(['']);

  const finish = async () => {
    const me = myName.trim();
    if (!me) return notify(L('ناقص', 'Missing'), L('اكتب اسمك.', 'Please enter your name.'));
    if (mode === 'family' && !careName.trim())
      return notify(L('ناقص', 'Missing'), L('اكتب اسم الشخص الذي ترعونه.', 'Enter the name of the person you care for.'));

    const meMember: Member = { id: newId(), name: me, role: 'member', color: MEMBER_COLORS[0] };
    const members: Member[] = [meMember];
    if (mode === 'family') {
      members.push({ id: newId(), name: careName.trim(), role: 'care', color: CARE_COLOR });
      others
        .map((n) => n.trim())
        .filter(Boolean)
        .forEach((n, i) =>
          members.push({ id: newId(), name: n, role: 'member', color: MEMBER_COLORS[(i + 1) % MEMBER_COLORS.length] }),
        );
    }
    dispatch({ type: 'setup', mode, members, meId: meMember.id });
    if (state.settings.notifications) ensurePermission().catch(() => {});
  };

  return (
    <Screen
      title={L('أهلاً بك 👋', 'Welcome 👋')}
      subtitle={L(
        'كل ما تريد تذكّره في مكان واحد: الأدوية، المواعيد، الاختبارات، والمهام — مع تنبيهات على هاتفك.',
        'Everything you need to remember in one place: medicines, appointments, exams and to-dos — with alerts on your phone.',
      )}
    >
      <Card style={{ marginTop: space.lg }}>
        <Segmented
          label={L('اللغة', 'Language')}
          value={lang}
          options={[
            { value: 'ar', label: 'العربية' },
            { value: 'en', label: 'English' },
          ]}
          onChange={(v) => dispatch({ type: 'settings', patch: { lang: v } })}
        />
        <Field label={L('اسمك', 'Your name')} value={myName} onChangeText={setMyName} />
      </Card>

      <Card>
        <T style={s.label}>{L('لمن التطبيق؟', 'Who is this for?')}</T>
        <View style={{ gap: space.sm }}>
          <ModeOption
            selected={mode === 'personal'}
            icon="🙋"
            title={L('لي أنا', 'Just me')}
            text={L('أدويتي، مواعيدي، اختباراتي، وأشيائي.', 'My medicines, appointments, exams and things.')}
            onPress={() => setMode('personal')}
          />
          <ModeOption
            selected={mode === 'family'}
            icon="👨‍👩‍👧"
            title={L('نرعى شخصاً معاً', 'We care for someone together')}
            text={L(
              'مثل إخوة يرعون الأب أو الأم، أو والدين لطفل: من أعطى الدواء، ومن دوره.',
              'E.g. siblings caring for a parent, or parents for a child: who gave the dose, whose turn it is.',
            )}
            onPress={() => setMode('family')}
          />
        </View>
      </Card>

      {mode === 'family' ? (
        <Card>
          <Field
            label={L('اسم الشخص الذي ترعونه', 'Name of the person you care for')}
            placeholder={L('مثال: الوالدة', 'e.g. Mom')}
            value={careName}
            onChangeText={setCareName}
          />
          <T style={s.label}>{L('من يشارك معك؟ (اختياري)', 'Who shares the care with you? (optional)')}</T>
          {others.map((name, i) => (
            <Row key={i} style={{ gap: space.sm }}>
              <View style={{ flex: 1 }}>
                <Field
                  label={`${L('الاسم', 'Name')} ${i + 1}`}
                  value={name}
                  onChangeText={(t) => setOthers((o) => o.map((x, j) => (j === i ? t : x)))}
                />
              </View>
              {others.length > 1 ? (
                <IconButton
                  icon="remove-circle-outline"
                  label={L('حذف', 'Remove')}
                  color={c.danger}
                  onPress={() => setOthers((o) => o.filter((_, j) => j !== i))}
                />
              ) : null}
            </Row>
          ))}
          <Button
            label={L('إضافة شخص', 'Add person')}
            kind="secondary"
            icon="person-add-outline"
            small
            onPress={() => setOthers((o) => [...o, ''])}
          />
        </Card>
      ) : null}

      <Muted style={{ marginTop: space.sm }}>
        {L('سنطلب إذن التنبيهات لنذكّرك بالمواعيد والأدوية.', "We'll ask for notification permission so we can remind you.")}
      </Muted>
      <Button label={L('ابدأ', 'Start')} icon="checkmark" onPress={finish} style={{ marginTop: space.md }} />
    </Screen>
  );
}

function ModeOption({
  selected,
  icon,
  title,
  text,
  onPress,
}: {
  selected: boolean;
  icon: string;
  title: string;
  text: string;
  onPress: () => void;
}) {
  const { c } = useUI();
  return (
    <Card
      onPress={onPress}
      style={{
        marginBottom: 0,
        borderWidth: 2,
        borderColor: selected ? c.primary : c.border,
        backgroundColor: selected ? c.primarySoft : c.card,
      }}
    >
      <Row style={{ gap: space.md }}>
        <T style={{ fontSize: 28 }}>{icon}</T>
        <View style={{ flex: 1 }}>
          <T style={{ fontWeight: '700' }}>{title}</T>
          <Muted>{text}</Muted>
        </View>
      </Row>
    </Card>
  );
}


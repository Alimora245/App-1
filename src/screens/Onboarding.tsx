import React, { useState } from 'react';
import { View } from 'react-native';
import { MEMBER_COLORS, newId, useStore } from '../store';
import { Button, Card, Chip, Field, IconButton, Muted, Row, Screen, T, notify, styles } from '../ui';
import { colors, space } from '../theme';
import { Member } from '../types';

/** First run: who is being cared for, who the siblings are, and who is holding this phone. */
export default function Onboarding() {
  const { dispatch } = useStore();
  const [parentName, setParentName] = useState('');
  const [siblingNames, setSiblingNames] = useState<string[]>(['', '']);
  const [meIndex, setMeIndex] = useState(0);

  const names = siblingNames.map((n) => n.trim());

  const finish = () => {
    const filled = names.map((n, i) => ({ n, i })).filter((x) => x.n);
    if (!parentName.trim()) return notify('ناقص', 'اكتب اسم الوالد أو الوالدة.');
    if (filled.length === 0) return notify('ناقص', 'أضف اسم أخ أو أخت واحد على الأقل.');
    if (!names[meIndex]) return notify('ناقص', 'اختر اسمك من القائمة.');

    const parent: Member = { id: newId(), name: parentName.trim(), role: 'parent', color: '#8D6E63' };
    dispatch({ type: 'upsertMember', member: parent });
    let meId = '';
    filled.forEach(({ n, i }, k) => {
      const m: Member = { id: newId(), name: n, role: 'sibling', color: MEMBER_COLORS[k % MEMBER_COLORS.length] };
      if (i === meIndex) meId = m.id;
      dispatch({ type: 'upsertMember', member: m });
    });
    dispatch({ type: 'setMe', id: meId });
  };

  return (
    <Screen title="أهلاً بكم 🤍" subtitle="مكان واحد للعائلة لرعاية الوالدين: الأدوية، المواعيد، التحاليل، والمهام.">
      <Card style={{ marginTop: space.lg }}>
        <Field
          label="اسم من نرعاه (الأب أو الأم)"
          placeholder="مثال: الوالدة أم محمد"
          value={parentName}
          onChangeText={setParentName}
        />
        <T style={styles.label}>الإخوة والأخوات</T>
        {siblingNames.map((name, i) => (
          <Row key={i} style={{ gap: space.sm, marginBottom: space.sm }}>
            <View style={{ flex: 1 }}>
              <Field
                label={`الاسم ${i + 1}`}
                placeholder="اسم الأخ أو الأخت"
                value={name}
                onChangeText={(t) => setSiblingNames((s) => s.map((x, j) => (j === i ? t : x)))}
              />
            </View>
            {siblingNames.length > 1 ? (
              <IconButton
                icon="remove-circle-outline"
                label="حذف"
                color={colors.danger}
                onPress={() => {
                  setSiblingNames((s) => s.filter((_, j) => j !== i));
                  setMeIndex((m) => (m === i ? 0 : m > i ? m - 1 : m));
                }}
              />
            ) : null}
          </Row>
        ))}
        <Button
          label="إضافة أخ أو أخت"
          kind="secondary"
          icon="person-add-outline"
          small
          onPress={() => setSiblingNames((s) => [...s, ''])}
        />
      </Card>

      <Card>
        <T style={styles.label}>من أنت؟</T>
        <Muted style={{ marginBottom: space.sm }}>
          نسجّل باسمك كل جرعة تؤكدها وكل مهمة تنجزها.
        </Muted>
        <View style={styles.chipWrap}>
          {names.map((n, i) =>
            n ? <Chip key={i} label={n} selected={meIndex === i} onPress={() => setMeIndex(i)} /> : null,
          )}
        </View>
      </Card>

      <Button label="ابدأ" icon="checkmark" onPress={finish} style={{ marginTop: space.md }} />
    </Screen>
  );
}

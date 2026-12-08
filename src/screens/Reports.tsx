import React, { useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { memberById, newId, useStore } from '../store';
import {
  Button,
  Card,
  confirm,
  Empty,
  Field,
  Muted,
  Row,
  Screen,
  Sheet,
  T,
  notify,
} from '../ui';
import { colors, radius, space } from '../theme';
import { Report } from '../types';
import { dateKey, formatDate, isValidDateKey } from '../dates';

type Draft = Omit<Report, 'id'> & { id: string };

export default function Reports() {
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);

  const reports = state.reports.slice().sort((a, b) => b.date.localeCompare(a.date));

  const open = (r?: Report) =>
    setDraft(r ?? { id: '', title: '', date: dateKey(), notes: '', imageUri: null, addedBy: state.meId });

  const pick = async (camera: boolean) => {
    if (!draft) return;
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return notify('لا يوجد إذن', 'اسمح للتطبيق بالوصول إلى الكاميرا أو الصور من الإعدادات.');
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) setDraft({ ...draft, imageUri: res.assets[0].uri });
  };

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) return notify('ناقص', 'اكتب اسم التحليل أو التقرير.');
    if (!isValidDateKey(draft.date)) return notify('تاريخ غير صحيح', 'اكتب التاريخ بصيغة 2026-12-31.');
    dispatch({
      type: 'upsertReport',
      report: { ...draft, id: draft.id || newId(), title: draft.title.trim(), notes: draft.notes.trim() },
    });
    setDraft(null);
  };

  return (
    <Screen
      title="التحاليل والتقارير"
      subtitle="صوّر نتيجة التحليل واحفظها مع ملاحظات الطبيب"
      action={<Button label="تقرير" icon="add" small onPress={() => open()} />}
    >
      <View style={{ height: space.md }} />
      {reports.length === 0 ? (
        <Empty icon="document-text-outline" text="لا توجد تقارير بعد." />
      ) : (
        reports.map((r) => {
          const by = memberById(state, r.addedBy);
          return (
            <Card key={r.id} onPress={() => open(r)}>
              <Row style={{ gap: space.md, alignItems: 'flex-start' }}>
                {r.imageUri ? (
                  <Pressable onPress={() => setViewing(r.imageUri)}>
                    <Image source={{ uri: r.imageUri }} style={{ width: 64, height: 64, borderRadius: radius.sm }} />
                  </Pressable>
                ) : null}
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{r.title}</T>
                  <Muted>{formatDate(r.date)}</Muted>
                  {r.notes ? <Muted style={{ marginTop: 4 }} numberOfLines={3}>{r.notes}</Muted> : null}
                  {by ? <Muted style={{ fontSize: 12, marginTop: 4 }}>أضافه: {by.name}</Muted> : null}
                </View>
              </Row>
            </Card>
          );
        })
      )}

      <Sheet
        visible={!!draft}
        title={draft?.id ? 'تعديل التقرير' : 'تقرير جديد'}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm('حذف التقرير؟', draft.title, () => {
                  dispatch({ type: 'removeReport', id: draft.id });
                  setDraft(null);
                }, 'حذف')
            : undefined
        }
      >
        {draft ? (
          <>
            <Field label="التحليل / التقرير" placeholder="مثال: تحليل السكر التراكمي" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
            <Field label="التاريخ" placeholder="2026-12-31" value={draft.date} onChangeText={(date) => setDraft({ ...draft, date })} />
            <Field label="النتيجة والملاحظات" placeholder="مثال: 7.2% — الطبيب قال نستمر على نفس الجرعة" multiline value={draft.notes} onChangeText={(notes) => setDraft({ ...draft, notes })} />
            {draft.imageUri ? (
              <View style={{ marginBottom: space.md }}>
                <Image source={{ uri: draft.imageUri }} style={{ width: '100%', height: 200, borderRadius: radius.sm, backgroundColor: colors.border }} resizeMode="contain" />
                <Button label="إزالة الصورة" kind="ghost" small onPress={() => setDraft({ ...draft, imageUri: null })} />
              </View>
            ) : null}
            <Row style={{ gap: space.sm }}>
              <Button label="تصوير" kind="secondary" icon="camera-outline" small style={{ flex: 1 }} onPress={() => pick(true)} />
              <Button label="من الصور" kind="secondary" icon="image-outline" small style={{ flex: 1 }} onPress={() => pick(false)} />
            </Row>
          </>
        ) : null}
      </Sheet>

      <Modal visible={!!viewing} transparent animationType="fade" onRequestClose={() => setViewing(null)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center' }} onPress={() => setViewing(null)}>
          {viewing ? <Image source={{ uri: viewing }} style={{ width: '100%', height: '80%' }} resizeMode="contain" /> : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

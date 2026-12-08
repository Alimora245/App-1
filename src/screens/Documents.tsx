import React, { useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { isFamily, memberById, newId, useStore } from '../store';
import { Button, Card, Empty, Field, Muted, Row, Screen, Sheet, T, notify, useConfirm } from '../ui';
import { useUI } from '../prefs';
import { radius, space } from '../theme';
import { Doc } from '../types';
import { dateKey, isValidDateKey } from '../dates';

/** Lab results, exam results, prescriptions, receipts… anything worth keeping a photo of. */
export default function Documents() {
  const { state, dispatch } = useStore();
  const { L, c, fmt } = useUI();
  const confirm = useConfirm();
  const [draft, setDraft] = useState<Doc | null>(null);
  const [viewing, setViewing] = useState<string | null>(null);

  const docs = state.docs.slice().sort((a, b) => b.date.localeCompare(a.date));

  const open = (d?: Doc) =>
    setDraft(d ?? { id: '', title: '', date: dateKey(), notes: '', imageUri: null, addedBy: state.meId });

  const pick = async (camera: boolean) => {
    if (!draft) return;
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted)
      return notify(L('لا يوجد إذن', 'No permission'), L('اسمح بالوصول إلى الكاميرا أو الصور من الإعدادات.', 'Allow camera or photo access in Settings.'));
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) setDraft({ ...draft, imageUri: res.assets[0].uri });
  };

  const save = () => {
    if (!draft) return;
    if (!draft.title.trim()) return notify(L('ناقص', 'Missing'), L('اكتب العنوان.', 'Enter a title.'));
    if (!isValidDateKey(draft.date)) return notify(L('تاريخ غير صحيح', 'Invalid date'), L('اكتب التاريخ بصيغة 2026-12-31.', 'Use the format 2026-12-31.'));
    dispatch({ type: 'upsertDoc', doc: { ...draft, id: draft.id || newId(), title: draft.title.trim(), notes: draft.notes.trim() } });
    setDraft(null);
  };

  return (
    <Screen
      title={L('المستندات', 'Documents')}
      subtitle={L('نتائج التحاليل والاختبارات، الوصفات، والأوراق المهمة', 'Lab and exam results, prescriptions, important papers')}
      action={<Button label={L('إضافة', 'Add')} icon="add" small onPress={() => open()} />}
    >
      <View style={{ height: space.md }} />
      {docs.length === 0 ? (
        <Empty icon="document-text-outline" text={L('لا توجد مستندات بعد.', 'No documents yet.')} />
      ) : (
        docs.map((d) => {
          const by = memberById(state, d.addedBy);
          return (
            <Card key={d.id} onPress={() => open(d)}>
              <Row style={{ gap: space.md, alignItems: 'flex-start' }}>
                {d.imageUri ? (
                  <Pressable onPress={() => setViewing(d.imageUri)}>
                    <Image source={{ uri: d.imageUri }} style={{ width: 64, height: 64, borderRadius: radius.sm }} />
                  </Pressable>
                ) : null}
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{d.title}</T>
                  <Muted>{fmt.date(d.date)}</Muted>
                  {d.notes ? <Muted style={{ marginTop: 4 }} numberOfLines={3}>{d.notes}</Muted> : null}
                  {by && isFamily(state) ? <Muted style={{ fontSize: 12, marginTop: 4 }}>{L(`أضافه: ${by.name}`, `Added by ${by.name}`)}</Muted> : null}
                </View>
              </Row>
            </Card>
          );
        })
      )}

      <Sheet
        visible={!!draft}
        title={draft?.id ? L('تعديل', 'Edit') : L('مستند جديد', 'New document')}
        onClose={() => setDraft(null)}
        onSave={save}
        onDelete={
          draft?.id
            ? () =>
                confirm(L('حذف؟', 'Delete?'), draft.title, () => {
                  dispatch({ type: 'removeDoc', id: draft.id });
                  setDraft(null);
                }, L('حذف', 'Delete'))
            : undefined
        }
      >
        {draft ? (
          <>
            <Field label={L('العنوان', 'Title')} placeholder={L('مثال: تحليل السكر التراكمي', 'e.g. HbA1c result')} value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} />
            <Field label={L('التاريخ', 'Date')} placeholder="2026-12-31" value={draft.date} onChangeText={(date) => setDraft({ ...draft, date })} />
            <Field label={L('النتيجة والملاحظات', 'Result and notes')} multiline value={draft.notes} onChangeText={(notes) => setDraft({ ...draft, notes })} />
            {draft.imageUri ? (
              <View style={{ marginBottom: space.md }}>
                <Image source={{ uri: draft.imageUri }} style={{ width: '100%', height: 200, borderRadius: radius.sm, backgroundColor: c.border }} resizeMode="contain" />
                <Button label={L('إزالة الصورة', 'Remove photo')} kind="ghost" small onPress={() => setDraft({ ...draft, imageUri: null })} />
              </View>
            ) : null}
            <Row style={{ gap: space.sm }}>
              <Button label={L('تصوير', 'Camera')} kind="secondary" icon="camera-outline" small style={{ flex: 1 }} onPress={() => pick(true)} />
              <Button label={L('من الصور', 'Photos')} kind="secondary" icon="image-outline" small style={{ flex: 1 }} onPress={() => pick(false)} />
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

import React from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius, space, Palette } from './theme';
import { Member } from './types';
import { useUI } from './prefs';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

// ---------- themed styles (one cached sheet per palette + direction) ----------

function makeStyles(c: Palette, rtl: boolean) {
  const start = rtl ? 'right' : 'left';
  const dir = rtl ? 'rtl' : 'ltr';
  return StyleSheet.create({
    text: { color: c.text, fontSize: 16, textAlign: start, writingDirection: dir },
    muted: { color: c.muted, fontSize: 14 },
    title: { fontSize: 28, fontWeight: '800', color: c.text },
    sectionTitle: { fontSize: 18, fontWeight: '700' },
    headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm },
    row: { flexDirection: 'row', alignItems: 'center' },
    card: {
      backgroundColor: c.card,
      borderRadius: radius.md,
      padding: space.lg,
      marginBottom: space.sm,
      borderWidth: 1,
      borderColor: c.border,
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: 12,
      paddingHorizontal: space.lg,
      borderRadius: radius.sm,
      borderWidth: 1.5,
    },
    buttonSmall: { paddingVertical: 7, paddingHorizontal: space.md },
    buttonText: { fontSize: 16, fontWeight: '700' },
    iconButton: { padding: 4 },
    label: { fontSize: 14, fontWeight: '600', marginBottom: 6, color: c.muted },
    input: {
      backgroundColor: c.input,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.sm,
      paddingHorizontal: space.md,
      paddingVertical: 10,
      fontSize: 16,
      color: c.text,
      textAlign: start,
      writingDirection: dir,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: 999,
      borderWidth: 1.5,
      backgroundColor: c.card,
    },
    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
    badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
    empty: { alignItems: 'center', paddingVertical: space.xl },
    sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: c.backdrop },
    sheet: {
      backgroundColor: c.bg,
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
      padding: space.lg,
      // Modals render outside the root view, so set direction again (native only; web uses <html dir>).
      ...(Platform.OS === 'web' ? null : { direction: dir }),
    },
  });
}

type Sheet = ReturnType<typeof makeStyles>;
const cache = new Map<string, Sheet>();

export function useStyles(): Sheet {
  const { c, rtl } = useUI();
  const key = `${c.scheme}-${rtl}`;
  let s = cache.get(key);
  if (!s) {
    s = makeStyles(c, rtl);
    cache.set(key, s);
  }
  return s;
}

// ---------- components ----------

/** Text aligned to the start of the line for the current language. */
export function T({ style, ...props }: TextProps) {
  const s = useStyles();
  return <Text {...props} style={[s.text, style]} />;
}

export function Muted({ style, ...props }: TextProps) {
  const s = useStyles();
  return <T {...props} style={[s.muted, style]} />;
}

export function Screen({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { c } = useUI();
  const s = useStyles();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ padding: space.lg, paddingTop: insets.top + space.lg, paddingBottom: 120 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={s.headerRow}>
        <View style={{ flex: 1 }}>
          <T style={s.title}>{title}</T>
          {subtitle ? <Muted>{subtitle}</Muted> : null}
        </View>
        {action}
      </View>
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={[s.row, { marginTop: space.xl, marginBottom: space.sm }]}>
      <T style={s.sectionTitle}>{children}</T>
      <View style={{ flex: 1 }} />
      {action}
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  const s = useStyles();
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  return <View style={[s.row, style]}>{children}</View>;
}

type ButtonKind = 'primary' | 'secondary' | 'danger' | 'ghost';

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  small,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: ButtonKind;
  icon?: IconName;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useUI();
  const s = useStyles();
  const p = {
    primary: { bg: c.primary, fg: c.onPrimary, border: c.primary },
    secondary: { bg: c.card, fg: c.primary, border: c.primary },
    danger: { bg: c.dangerSoft, fg: c.danger, border: c.dangerSoft },
    ghost: { bg: 'transparent', fg: c.muted, border: 'transparent' },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.button,
        small && s.buttonSmall,
        { backgroundColor: p.bg, borderColor: p.border },
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={p.fg} /> : null}
      <Text style={[s.buttonText, small && { fontSize: 14 }, { color: p.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  color,
  label,
}: {
  icon: IconName;
  onPress: () => void;
  color?: string;
  label: string;
}) {
  const { c } = useUI();
  const s = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [s.iconButton, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={icon} size={24} color={color ?? c.primary} />
    </Pressable>
  );
}

export function Field({ label, hint, style, ...props }: TextInputProps & { label: string; hint?: string }) {
  const { c } = useUI();
  const s = useStyles();
  return (
    <View style={{ marginBottom: space.md }}>
      <T style={s.label}>{label}</T>
      <TextInput
        placeholderTextColor={c.faint}
        {...props}
        style={[s.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }, style]}
      />
      {hint ? <Muted style={{ fontSize: 12, marginTop: 4 }}>{hint}</Muted> : null}
    </View>
  );
}

export function Avatar({ member, size = 32 }: { member?: Member; size?: number }) {
  const { c } = useUI();
  const letter = member?.name.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: member?.color ?? c.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.45 }}>{letter}</Text>
    </View>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: IconName;
}) {
  const { c } = useUI();
  const s = useStyles();
  const col = color ?? c.primary;
  const fg = selected ? (color ? '#fff' : c.onPrimary) : c.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        s.chip,
        { flexDirection: 'row', alignItems: 'center', gap: 4 },
        selected ? { backgroundColor: col, borderColor: col } : { borderColor: c.border },
      ]}
    >
      {icon ? <Ionicons name={icon} size={15} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

/** On/off switch. Drawn by hand: the built-in web Switch breaks in right-to-left pages. */
export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { c } = useUI();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      hitSlop={8}
      style={{
        width: 52,
        height: 30,
        flexShrink: 0,
        borderRadius: 15,
        padding: 3,
        backgroundColor: value ? c.primary : c.border,
        alignItems: value ? 'flex-end' : 'flex-start',
      }}
    >
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff' }} />
    </Pressable>
  );
}

/** A row of chips where exactly one value is selected. */
export function Segmented<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string;
  value: V;
  options: { value: V; label: string; icon?: IconName }[];
  onChange: (v: V) => void;
}) {
  const s = useStyles();
  return (
    <View style={{ marginBottom: space.md }}>
      {label ? <T style={s.label}>{label}</T> : null}
      <View style={s.chipWrap}>
        {options.map((o) => (
          <Chip key={o.value} label={o.label} icon={o.icon} selected={value === o.value} onPress={() => onChange(o.value)} />
        ))}
      </View>
    </View>
  );
}

/** Pick one person (or none). */
export function MemberPicker({
  label,
  members,
  value,
  onChange,
  allowNone = true,
}: {
  label: string;
  members: Member[];
  value: string | null;
  onChange: (id: string | null) => void;
  allowNone?: boolean;
}) {
  const s = useStyles();
  const { L } = useUI();
  return (
    <View style={{ marginBottom: space.md }}>
      <T style={s.label}>{label}</T>
      <View style={s.chipWrap}>
        {allowNone ? <Chip label={L('بدون', 'Nobody')} selected={value === null} onPress={() => onChange(null)} /> : null}
        {members.map((m) => (
          <Chip key={m.id} label={m.name} color={m.color} selected={value === m.id} onPress={() => onChange(m.id)} />
        ))}
      </View>
    </View>
  );
}

export function Badge({ label, tone = 'muted' }: { label: string; tone?: 'muted' | 'done' | 'warn' | 'danger' | 'primary' }) {
  const { c } = useUI();
  const s = useStyles();
  const p = {
    muted: { bg: c.neutralSoft, fg: c.muted },
    done: { bg: c.doneSoft, fg: c.done },
    warn: { bg: c.warnSoft, fg: c.warn },
    danger: { bg: c.dangerSoft, fg: c.danger },
    primary: { bg: c.primarySoft, fg: c.primary },
  }[tone];
  return (
    <View style={[s.badge, { backgroundColor: p.bg }]}>
      <Text style={{ color: p.fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  const { c } = useUI();
  const s = useStyles();
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={36} color={c.faint} />
      <Muted style={{ textAlign: 'center', marginTop: space.sm }}>{text}</Muted>
    </View>
  );
}

export function Sheet({
  visible,
  title,
  onClose,
  onSave,
  saveLabel,
  onDelete,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  onSave?: () => void;
  saveLabel?: string;
  onDelete?: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { c, L } = useUI();
  const s = useStyles();
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.sheetBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[s.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={[s.row, { marginBottom: space.md }]}>
            <T style={s.sectionTitle}>{title}</T>
            <View style={{ flex: 1 }} />
            <IconButton icon="close" label={L('إغلاق', 'Close')} color={c.muted} onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 520 }}>
            {children}
          </ScrollView>
          <View style={[s.row, { gap: space.sm, marginTop: space.md }]}>
            {onSave ? <Button label={saveLabel ?? L('حفظ', 'Save')} onPress={onSave} style={{ flex: 1 }} /> : null}
            {onDelete ? <Button label={L('حذف', 'Delete')} kind="danger" icon="trash-outline" onPress={onDelete} /> : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Yes/no confirmation that also works in the web preview. */
export function confirm(title: string, message: string, onYes: () => void, yesLabel: string, cancelLabel: string) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (globalThis.confirm?.(`${title}\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: yesLabel, style: 'destructive', onPress: onYes },
  ]);
}

export function notify(title: string, message: string) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    globalThis.alert?.(`${title}\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

/** confirm() with the right button labels for the current language. */
export function useConfirm() {
  const { L } = useUI();
  return (title: string, message: string, onYes: () => void, yes?: string) =>
    confirm(title, message, onYes, yes ?? L('نعم', 'Yes'), L('إلغاء', 'Cancel'));
}

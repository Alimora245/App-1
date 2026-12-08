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
import { colors, radius, space } from './theme';
import { Member } from './types';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Right-aligned text; the whole app is laid out right-to-left. */
export function T({ style, ...props }: TextProps) {
  return <Text {...props} style={[styles.text, style]} />;
}

export function Muted({ style, ...props }: TextProps) {
  return <T {...props} style={[styles.muted, style]} />;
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
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space.lg, paddingTop: insets.top + space.lg, paddingBottom: 120 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <T style={styles.title}>{title}</T>
          {subtitle ? <Muted>{subtitle}</Muted> : null}
        </View>
        {action}
      </View>
      {children}
    </ScrollView>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <View style={[styles.row, { marginTop: space.xl, marginBottom: space.sm }]}>
      <T style={styles.sectionTitle}>{children}</T>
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
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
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
  const palette = {
    primary: { bg: colors.primary, fg: '#fff', border: colors.primary },
    secondary: { bg: colors.card, fg: colors.primary, border: colors.primary },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerSoft },
    ghost: { bg: 'transparent', fg: colors.muted, border: 'transparent' },
  }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: palette.bg, borderColor: palette.border },
        (pressed || disabled) && { opacity: disabled ? 0.45 : 0.8 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={palette.fg} /> : null}
      <Text style={[styles.buttonText, small && { fontSize: 14 }, { color: palette.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  color = colors.primary,
  label,
}: {
  icon: IconName;
  onPress: () => void;
  color?: string;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={10}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  style,
  ...props
}: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ marginBottom: space.md }}>
      <T style={styles.label}>{label}</T>
      <TextInput
        placeholderTextColor="#A3A9AA"
        {...props}
        style={[styles.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }, style]}
      />
      {hint ? <Muted style={{ fontSize: 12, marginTop: 4 }}>{hint}</Muted> : null}
    </View>
  );
}

export function Avatar({ member, size = 32 }: { member?: Member; size?: number }) {
  const letter = member?.name.trim().charAt(0) || '؟';
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: member?.color ?? colors.border,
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
  color = colors.primary,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        selected ? { backgroundColor: color, borderColor: color } : { borderColor: colors.border },
      ]}
    >
      <Text style={{ color: selected ? '#fff' : colors.text, fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

/** Pick one family member (or none). */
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
  return (
    <View style={{ marginBottom: space.md }}>
      <T style={styles.label}>{label}</T>
      <View style={styles.chipWrap}>
        {allowNone ? <Chip label="بدون" selected={value === null} onPress={() => onChange(null)} /> : null}
        {members.map((m) => (
          <Chip key={m.id} label={m.name} color={m.color} selected={value === m.id} onPress={() => onChange(m.id)} />
        ))}
      </View>
    </View>
  );
}

export function Badge({ label, tone = 'muted' }: { label: string; tone?: 'muted' | 'done' | 'warn' | 'danger' | 'primary' }) {
  const p = {
    muted: { bg: '#EFEDE7', fg: colors.muted },
    done: { bg: colors.doneSoft, fg: colors.done },
    warn: { bg: colors.warnSoft, fg: colors.warn },
    danger: { bg: colors.dangerSoft, fg: colors.danger },
    primary: { bg: colors.primarySoft, fg: colors.primary },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: p.bg }]}>
      <Text style={{ color: p.fg, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function Empty({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={36} color={colors.border} />
      <Muted style={{ textAlign: 'center', marginTop: space.sm }}>{text}</Muted>
    </View>
  );
}

export function Sheet({
  visible,
  title,
  onClose,
  onSave,
  saveLabel = 'حفظ',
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
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.sheetBackdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={[styles.row, { marginBottom: space.md }]}>
            <T style={styles.sectionTitle}>{title}</T>
            <View style={{ flex: 1 }} />
            <IconButton icon="close" label="إغلاق" color={colors.muted} onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 520 }}>
            {children}
          </ScrollView>
          <View style={[styles.row, { gap: space.sm, marginTop: space.md }]}>
            {onSave ? <Button label={saveLabel} onPress={onSave} style={{ flex: 1 }} /> : null}
            {onDelete ? <Button label="حذف" kind="danger" icon="trash-outline" onPress={onDelete} /> : null}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Yes/no confirmation that also works in the web preview. */
export function confirm(title: string, message: string, onYes: () => void, yesLabel = 'نعم') {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (globalThis.confirm?.(`${title}\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'إلغاء', style: 'cancel' },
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

export const styles = StyleSheet.create({
  text: { color: colors.text, fontSize: 16, textAlign: 'right', writingDirection: 'rtl' },
  muted: { color: colors.muted, fontSize: 14 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: space.lg,
    marginBottom: space.sm,
    borderWidth: 1,
    borderColor: colors.border,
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
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6, color: colors.muted },
  input: {
    backgroundColor: '#FBFAF7',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    backgroundColor: colors.card,
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  empty: { alignItems: 'center', paddingVertical: space.xl },
  sheetBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    ...(Platform.OS === 'web' ? null : { direction: 'rtl' as const }),
  },
});

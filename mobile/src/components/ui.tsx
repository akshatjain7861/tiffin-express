import React from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius, shadow, space, STATUS_META } from '../theme';

export const Card = ({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[]; onPress?: () => void }) =>
  onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style as any, pressed && { opacity: 0.92, transform: [{ scale: 0.995 }] }]}>{children}</Pressable>
  ) : <View style={[styles.card, style as any]}>{children}</View>;

type BtnProps = { title: string; onPress?: () => void; variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'accent'; loading?: boolean; disabled?: boolean; icon?: keyof typeof Ionicons.glyphMap; style?: ViewStyle; small?: boolean };
export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small }: BtnProps) {
  const v = {
    primary: { bg: colors.primary, fg: '#fff', border: colors.primary },
    accent: { bg: colors.accent, fg: colors.text, border: colors.accent },
    danger: { bg: colors.danger, fg: '#fff', border: colors.danger },
    outline: { bg: '#fff', fg: colors.primary, border: colors.primary },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
  }[variant];
  return (
    <Pressable disabled={disabled || loading} onPress={onPress}
      style={({ pressed }) => [styles.btn, small && styles.btnSmall, { backgroundColor: v.bg, borderColor: v.border, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      {loading ? <ActivityIndicator color={v.fg} /> : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={small ? 15 : 18} color={v.fg} style={{ marginRight: 6 }} />}
          <Text style={[styles.btnText, small && { fontSize: 13 }, { color: v.fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export const VegDot = ({ veg }: { veg: boolean }) => (
  <View style={[styles.vegBox, { borderColor: veg ? colors.veg : colors.nonveg }]}>
    <View style={[styles.vegDot, { backgroundColor: veg ? colors.veg : colors.nonveg }]} />
  </View>
);

export const StatusPill = ({ status }: { status: string }) => {
  const m = STATUS_META[status] || STATUS_META.placed;
  return (
    <View style={[styles.pill, { backgroundColor: m.bg }]}>
      <Ionicons name={m.icon as any} size={13} color={m.color} />
      <Text style={[styles.pillText, { color: m.color }]}>{m.label}</Text>
    </View>
  );
};

export const Chip = ({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: keyof typeof Ionicons.glyphMap }) => (
  <Pressable onPress={onPress} style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
    {icon && <Ionicons name={icon} size={14} color={active ? '#fff' : colors.text} style={{ marginRight: 4 }} />}
    <Text style={{ fontWeight: '600', fontSize: 13, color: active ? '#fff' : colors.text }}>{label}</Text>
  </Pressable>
);

export const Loader = ({ label }: { label?: string }) => (
  <View style={styles.center}>
    <ActivityIndicator size="large" color={colors.primary} />
    {label && <Text style={[font.small, { marginTop: 10 }]}>{label}</Text>}
  </View>
);

export const Empty = ({ icon, title, text, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string; action?: React.ReactNode }) => (
  <View style={styles.center}>
    <View style={styles.emptyIcon}><Ionicons name={icon} size={40} color={colors.primary} /></View>
    <Text style={[font.h3, { marginTop: 14, textAlign: 'center' }]}>{title}</Text>
    {text && <Text style={[font.small, { marginTop: 6, textAlign: 'center', maxWidth: 260, lineHeight: 18 }]}>{text}</Text>}
    {action && <View style={{ marginTop: 18 }}>{action}</View>}
  </View>
);

export const ErrorBox = ({ message, onRetry }: { message: string; onRetry?: () => void }) => (
  <Empty icon="cloud-offline-outline" title="Something went wrong" text={message} action={onRetry && <Button small title="Try again" icon="refresh" onPress={onRetry} />} />
);

export function Input({ label, icon, error, ...p }: TextInputProps & { label?: string; icon?: keyof typeof Ionicons.glyphMap; error?: string }) {
  return (
    <View style={{ marginBottom: space(3.5) }}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View style={[styles.input, !!error && { borderColor: colors.danger }]}>
        {icon && <Ionicons name={icon} size={18} color={colors.muted} style={{ marginRight: 8 }} />}
        <TextInput placeholderTextColor="#9AA39E" style={styles.inputText} {...p} />
      </View>
      {!!error && <Text style={{ color: colors.danger, fontSize: 12, marginTop: 4 }}>{error}</Text>}
    </View>
  );
}

export const Stepper = ({ qty, onAdd, onRemove }: { qty: number; onAdd: () => void; onRemove: () => void }) =>
  qty === 0 ? (
    <Pressable onPress={onAdd} style={styles.addBtn}><Text style={styles.addText}>ADD</Text><Ionicons name="add" size={14} color={colors.primary} /></Pressable>
  ) : (
    <View style={[styles.addBtn, { backgroundColor: colors.primary, justifyContent: 'space-between' }]}>
      <Pressable hitSlop={8} onPress={onRemove}><Ionicons name="remove" size={16} color="#fff" /></Pressable>
      <Text style={[styles.addText, { color: '#fff' }]}>{qty}</Text>
      <Pressable hitSlop={8} onPress={onAdd}><Ionicons name="add" size={16} color="#fff" /></Pressable>
    </View>
  );

export const Thumb = ({ uri, size = 84, style }: { uri?: string; size?: number; style?: any }) =>
  uri ? <Image source={{ uri }} style={[{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.primarySoft }, style]} />
    : <View style={[{ width: size, height: size, borderRadius: radius.md, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }, style]}><Ionicons name="restaurant" size={size / 3} color={colors.primary} /></View>;

export const SectionTitle = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <View style={[styles.row, { justifyContent: 'space-between', marginTop: space(5), marginBottom: space(3) }]}>
    <Text style={font.h2}>{children}</Text>{right}
  </View>
);

export const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space(4), ...shadow },
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { height: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, borderWidth: 1.5 },
  btnSmall: { height: 38, paddingHorizontal: 14, borderRadius: 10 },
  btnText: { fontWeight: '700', fontSize: 15 },
  vegBox: { width: 14, height: 14, borderWidth: 1.5, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  vegDot: { width: 6, height: 6, borderRadius: 3 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, alignSelf: 'flex-start' },
  pillText: { fontSize: 12, fontWeight: '700' },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: '#fff', marginRight: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, minHeight: 260 },
  emptyIcon: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, height: 50 },
  inputText: { flex: 1, fontSize: 15, color: colors.text, height: '100%' },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, width: 86, height: 34, borderRadius: 10, borderWidth: 1.5, borderColor: colors.primary, backgroundColor: '#fff', paddingHorizontal: 10 },
  addText: { fontWeight: '800', color: colors.primary, fontSize: 13 },
});

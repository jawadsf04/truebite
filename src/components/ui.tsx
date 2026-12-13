import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fmtTime } from '@/lib/notify';
import { C, R, S } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, scroll = true }: { children: ReactNode; scroll?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screen, { flex: 1 }]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, tint }: { children: ReactNode; style?: StyleProp<ViewStyle>; tint?: string }) {
  return <View style={[styles.card, tint ? { backgroundColor: tint, borderColor: 'transparent' } : null, style]}>{children}</View>;
}

export function H1({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h1, style]}>{children}</Text>;
}
export function H2({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.h2, style]}>{children}</Text>;
}
export function T({ children, style, soft, small }: { children: ReactNode; style?: StyleProp<TextStyle>; soft?: boolean; small?: boolean }) {
  return <Text style={[styles.body, soft && { color: C.textSoft }, small && { fontSize: 13 }, style]}>{children}</Text>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{children}</Text>
      {right}
    </View>
  );
}

type BtnProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  color?: string;
  disabled?: boolean;
};

export function Button({ label, onPress, variant = 'primary', icon, style, color = C.rose, disabled }: BtnProps) {
  const bg = variant === 'primary' ? color : variant === 'danger' ? C.dangerSoft : variant === 'secondary' ? C.card : 'transparent';
  const fg = variant === 'primary' ? C.white : variant === 'danger' ? C.danger : variant === 'secondary' ? C.text : color;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant === 'secondary' && { borderWidth: 1, borderColor: C.border },
        style,
      ]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.btnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
  color = C.rose,
  icon,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: IconName;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={[styles.chip, active ? { backgroundColor: color, borderColor: color } : null]}>
      {icon ? <Ionicons name={icon} size={14} color={active ? C.white : C.textSoft} /> : null}
      <Text style={[styles.chipText, active ? { color: C.white } : null]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, suffix, ...props }: TextInputProps & { label?: string; suffix?: string }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.fieldWrap}>
        <TextInput placeholderTextColor={C.textMuted} {...props} style={[styles.field, props.style]} />
        {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
      </View>
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  step = 1,
  min = 0,
  max = 9999,
  format = (v: number) => String(v),
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  format?: (v: number) => string;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityLabel="Decrease" onPress={() => onChange(clamp(value - step))} style={styles.stepBtn}>
        <Ionicons name="remove" size={18} color={C.roseDark} />
      </Pressable>
      <Text style={styles.stepValue}>{format(value)}</Text>
      <Pressable accessibilityLabel="Increase" onPress={() => onChange(clamp(value + step))} style={styles.stepBtn}>
        <Ionicons name="add" size={18} color={C.roseDark} />
      </Pressable>
    </View>
  );
}

export function TimePicker({ hour, minute, onChange }: { hour: number; minute: number; onChange: (h: number, m: number) => void }) {
  const total = hour * 60 + minute;
  const shift = (d: number) => {
    const t = (total + d + 1440) % 1440;
    onChange(Math.floor(t / 60), t % 60);
  };
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityLabel="Earlier" onPress={() => shift(-15)} style={styles.stepBtn}>
        <Ionicons name="chevron-back" size={18} color={C.roseDark} />
      </Pressable>
      <Text style={[styles.stepValue, { minWidth: 82 }]}>{fmtTime(hour, minute)}</Text>
      <Pressable accessibilityLabel="Later" onPress={() => shift(15)} style={styles.stepBtn}>
        <Ionicons name="chevron-forward" size={18} color={C.roseDark} />
      </Pressable>
    </View>
  );
}

export function Progress({ value, color = C.rose, track = C.roseSoft, height = 8 }: { value: number; color?: string; track?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, backgroundColor: track, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export function IconBubble({ name, color, bg, size = 36 }: { name: IconName; color: string; bg: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={size * 0.5} color={color} />
    </View>
  );
}

export function Stat({ label, value, sub, tint, color }: { label: string; value: string; sub?: string; tint: string; color: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: tint }]}>
      <Text style={[styles.statLabel, { color }]}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      {sub ? <Text style={[styles.statLabel, { color }]}>{sub}</Text> : null}
    </View>
  );
}

export function Row({ children, style, gap = S.sm }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  screen: { padding: S.lg, paddingBottom: 120, gap: S.lg, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, gap: S.md, borderWidth: 1, borderColor: C.border },
  h1: { fontSize: 26, fontWeight: '700', color: C.text, letterSpacing: -0.3 },
  h2: { fontSize: 18, fontWeight: '600', color: C.text },
  body: { fontSize: 15, color: C.text, lineHeight: 21 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: -4 },
  section: { fontSize: 13, fontWeight: '600', color: C.textSoft, textTransform: 'uppercase', letterSpacing: 0.8 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, paddingHorizontal: 18, borderRadius: R.md },
  btnText: { fontSize: 16, fontWeight: '600' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: R.pill, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  chipText: { fontSize: 14, color: C.text, fontWeight: '500' },
  label: { fontSize: 13, color: C.textSoft, fontWeight: '500' },
  fieldWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14 },
  field: { flex: 1, paddingVertical: 12, fontSize: 16, color: C.text },
  suffix: { color: C.textSoft, fontSize: 15, marginLeft: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.roseSoft, borderRadius: R.pill, padding: 4 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  stepValue: { minWidth: 56, textAlign: 'center', fontSize: 15, fontWeight: '600', color: C.roseDark },
  stat: { flex: 1, borderRadius: R.md, padding: S.md, gap: 2 },
  statLabel: { fontSize: 12, fontWeight: '500' },
  statValue: { fontSize: 22, fontWeight: '700' },
});

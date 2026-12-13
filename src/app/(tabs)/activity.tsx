import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { WeightChart } from '@/components/charts';
import { Button, Card, Chip, Field, H1, IconBubble, Progress, Row, Screen, SectionTitle, Stepper, T, TimePicker, type IconName } from '@/components/ui';
import { cyclePhase, dateKey, lastNDays, parseKey, WEEKDAY_SHORT, weightTrend } from '@/lib/health';
import { cancel, fmtTime, notificationsSupported, scheduleWeekly } from '@/lib/notify';
import { latestWeight, useStore, type Reminder, type ReminderKey } from '@/lib/store';
import { C, R, S } from '@/lib/theme';
import { useSteps } from '@/lib/useSteps';

const WORKOUTS: { id: string; label: string; icon: IconName }[] = [
  { id: 'gym', label: 'Gym', icon: 'barbell' },
  { id: 'walk', label: 'Walk', icon: 'walk' },
  { id: 'run', label: 'Run', icon: 'speedometer' },
  { id: 'yoga', label: 'Yoga', icon: 'flower' },
  { id: 'pilates', label: 'Pilates', icon: 'body' },
  { id: 'dance', label: 'Dance', icon: 'musical-notes' },
];

const REMINDER_TEXT: Record<ReminderKey, { title: string; body: string; label: string; icon: IconName; color: string; bg: string }> = {
  gym: { title: 'Workout time 💪', body: 'Your future self will thank you. Time for the gym!', label: 'Gym reminder', icon: 'barbell', color: C.roseDark, bg: C.roseSoft },
  walk: { title: 'Time for a walk 🚶‍♀️', body: 'A 20-minute walk adds about 2,000 steps. Let’s go!', label: 'Walk reminder', icon: 'walk', color: C.mintDark, bg: C.mintSoft },
  weighIn: { title: 'Morning weigh-in ⚖️', body: 'Step on the scale before breakfast and log it in TrueBite.', label: 'Weigh-in reminder', icon: 'scale', color: C.skyDark, bg: C.skySoft },
};

export default function Body() {
  const profile = useStore((s) => s.profile)!;
  const setProfile = useStore((s) => s.setProfile);
  const weights = useStore((s) => s.weights);
  const steps = useStore((s) => s.steps[dateKey()] ?? 0);
  const setSteps = useStore((s) => s.setSteps);
  const workouts = useStore((s) => s.workouts);
  const toggleWorkout = useStore((s) => s.toggleWorkout);
  const logWeight = useStore((s) => s.logWeight);
  const { available: pedometer } = useSteps();
  const [kgText, setKgText] = useState('');
  const [kgError, setKgError] = useState('');

  const today = dateKey();
  const current = latestWeight({ weights, profile });
  const change = Math.round((current - profile.startWeightKg) * 10) / 10;
  const phase = cyclePhase(profile, today);
  const recent = weightTrend(weights.slice(-30));
  const trendNow = recent.length ? recent[recent.length - 1].trend : current;
  const todayWorkout = workouts[today];
  const week = lastNDays(7);

  function saveKg() {
    const kg = Number(kgText.replace(',', '.'));
    if (!kg || kg < 30 || kg > 300) {
      setKgError('Enter your weight in kg.');
      return;
    }
    logWeight(kg);
    setKgText('');
    setKgError('');
  }

  return (
    <Screen>
      <H1>Body and activity</H1>

      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View>
            <T soft small>
              Current weight
            </T>
            <Text style={styles.big}>{current} kg</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <T soft small>
              Since you started
            </T>
            <Text style={[styles.mid, { color: change <= 0 ? C.mintDark : C.peachDark }]}>
              {change > 0 ? '+' : ''}
              {change} kg
            </Text>
          </View>
        </Row>
        {recent.length > 1 ? (
          <WeightChart
            goal={profile.goalWeightKg !== profile.startWeightKg ? profile.goalWeightKg : undefined}
            points={recent.map((p) => {
              const ph = cyclePhase(profile, p.date);
              return { label: `${parseKey(p.date).getDate()}/${parseKey(p.date).getMonth() + 1}`, value: p.kg, trend: p.trend, highlight: ph?.waterRetention };
            })}
          />
        ) : (
          <T soft small>
            Log your weight for a few days to see your trend line.
          </T>
        )}
        <Row gap={14} style={{ flexWrap: 'wrap' }}>
          <Legend color={C.rose} label={`True trend ${trendNow} kg`} />
          {profile.cycleTracking ? <Legend color={C.lavender} label="Water-retention days" dot /> : null}
          {profile.goalWeightKg !== profile.startWeightKg ? <Legend color={C.mint} label={`Goal ${profile.goalWeightKg} kg`} /> : null}
        </Row>
        {phase?.waterRetention ? (
          <View style={styles.note}>
            <Ionicons name="information-circle" size={18} color={C.lavenderDark} />
            <Text style={{ color: C.lavenderDark, fontSize: 13, flex: 1 }}>
              You&apos;re in your {phase.name.toLowerCase()} phase. A higher number on the scale now is usually water, not
              fat. Watch the trend line instead.
            </Text>
          </View>
        ) : null}
        <Row>
          <Field value={kgText} onChangeText={(t) => { setKgText(t); setKgError(''); }} keyboardType="decimal-pad" placeholder="Log today's weight" suffix="kg" />
          <Button label="Save" onPress={saveKg} style={{ paddingVertical: 12 }} />
        </Row>
        {kgError ? <Text style={{ color: C.danger, fontSize: 13 }}>{kgError}</Text> : null}
      </Card>

      {profile.cycleTracking ? (
        <Card tint={C.lavenderSoft}>
          <Row>
            <IconBubble name="flower" color={C.lavenderDark} bg={C.card} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: C.lavenderDark, fontWeight: '700', fontSize: 15 }}>
                {phase ? `Day ${phase.day} · ${phase.name} phase` : 'Cycle tracking'}
              </Text>
              <Text style={{ color: C.lavenderDark, fontSize: 13 }}>{phase?.tip ?? 'Tell us when your period starts.'}</Text>
            </View>
          </Row>
          <Button
            label="My period started today"
            variant="secondary"
            icon="water"
            onPress={() => setProfile({ ...profile, lastPeriodStart: today })}
          />
        </Card>
      ) : null}

      <SectionTitle>Steps</SectionTitle>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <IconBubble name="footsteps" color={C.mintDark} bg={C.mintSoft} />
            <View>
              <Text style={styles.mid}>{steps.toLocaleString()}</Text>
              <T soft small>
                of {profile.stepGoal.toLocaleString()} · about {Math.round(steps * 0.04)} kcal burned
              </T>
            </View>
          </Row>
          {steps >= profile.stepGoal ? <Ionicons name="trophy" size={26} color={C.peach} /> : null}
        </Row>
        <Progress value={steps / profile.stepGoal} color={C.mint} track={C.mintSoft} height={10} />
        {pedometer === false ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <T soft small style={{ flex: 1 }}>
              Step sensor not available here. Add steps by hand.
            </T>
            <Stepper value={steps} onChange={setSteps} step={500} max={100000} format={(v) => v.toLocaleString()} />
          </Row>
        ) : pedometer ? (
          <T soft small>
            Counting live from your phone&apos;s motion sensor.
          </T>
        ) : null}
      </Card>

      <SectionTitle>Today&apos;s workout</SectionTitle>
      <Card>
        <Row gap={6} style={{ flexWrap: 'wrap' }}>
          {WORKOUTS.map((w) => (
            <Chip key={w.id} label={w.label} icon={w.icon} active={todayWorkout === w.id} onPress={() => toggleWorkout(w.id)} />
          ))}
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          {week.map((d) => {
            const done = !!workouts[d];
            return (
              <View key={d} style={{ alignItems: 'center', gap: 4 }}>
                <View style={[styles.day, done && { backgroundColor: C.rose }, d === today && !done && { borderColor: C.rose }]}>
                  {done ? <Ionicons name="checkmark" size={16} color={C.white} /> : null}
                </View>
                <Text style={{ fontSize: 11, color: C.textSoft }}>{WEEKDAY_SHORT[parseKey(d).getDay()]}</Text>
              </View>
            );
          })}
        </Row>
      </Card>

      <SectionTitle>Reminders</SectionTitle>
      {!notificationsSupported ? (
        <Card tint={C.peachSoft}>
          <Text style={{ color: C.peachDark, fontSize: 13 }}>
            Reminders are phone notifications, so they work in the iPhone and Android app but not in this web preview.
          </Text>
        </Card>
      ) : null}
      {(['gym', 'walk', 'weighIn'] as ReminderKey[]).map((k) => (
        <ReminderCard key={k} k={k} />
      ))}
    </Screen>
  );
}

function ReminderCard({ k }: { k: ReminderKey }) {
  const r = useStore((s) => s.reminders[k]);
  const setReminder = useStore((s) => s.setReminder);
  const meta = REMINDER_TEXT[k];
  const [busy, setBusy] = useState(false);

  async function apply(next: Reminder) {
    setBusy(true);
    try {
      await cancel(r.notificationIds);
      const ids = next.enabled && next.days.length ? await scheduleWeekly(meta.title, meta.body, next.days, next.hour, next.minute) : [];
      setReminder(k, { ...next, notificationIds: ids });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <Row>
        <IconBubble name={meta.icon} color={meta.color} bg={meta.bg} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600', fontSize: 15, color: C.text }}>{meta.label}</Text>
          <Text style={{ fontSize: 13, color: C.textSoft }}>
            {r.enabled
              ? `${r.days.length === 7 ? 'Every day' : r.days.map((d) => WEEKDAY_SHORT[d - 1]).join(', ')} at ${fmtTime(r.hour, r.minute)}`
              : 'Off'}
          </Text>
        </View>
        <Switch
          value={r.enabled}
          disabled={busy}
          onValueChange={(v) => apply({ ...r, enabled: v })}
          trackColor={{ true: C.rose, false: C.border }}
          thumbColor={C.white}
        />
      </Row>
      {r.enabled ? (
        <>
          {k === 'gym' ? (
            <Row gap={4} style={{ justifyContent: 'space-between' }}>
              {WEEKDAY_SHORT.map((label, i) => {
                const d = i + 1;
                const on = r.days.includes(d);
                return (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => apply({ ...r, days: on ? r.days.filter((x) => x !== d) : [...r.days, d].sort() })}
                    style={[styles.weekday, on && { backgroundColor: C.rose, borderColor: C.rose }]}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: on ? C.white : C.textSoft }}>{label[0]}</Text>
                  </Pressable>
                );
              })}
            </Row>
          ) : null}
          <Row style={{ justifyContent: 'space-between' }}>
            <T soft small>
              Time
            </T>
            <TimePicker hour={r.hour} minute={r.minute} onChange={(h, m) => apply({ ...r, hour: h, minute: m })} />
          </Row>
        </>
      ) : null}
    </Card>
  );
}

function Legend({ color, label, dot }: { color: string; label: string; dot?: boolean }) {
  return (
    <Row gap={6}>
      <View style={{ width: dot ? 8 : 14, height: dot ? 8 : 3, borderRadius: 4, backgroundColor: color }} />
      <Text style={{ fontSize: 12, color: C.textSoft }}>{label}</Text>
    </Row>
  );
}

const styles = StyleSheet.create({
  big: { fontSize: 30, fontWeight: '700', color: C.text },
  mid: { fontSize: 22, fontWeight: '700', color: C.text },
  note: { flexDirection: 'row', gap: 8, backgroundColor: C.lavenderSoft, padding: S.md, borderRadius: R.md },
  day: { width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  weekday: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
});

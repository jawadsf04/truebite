import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bars, Ring, WeightChart } from '@/components/charts';
import { Button, Card, Row, Screen, SectionTitle, Stat, T } from '@/components/ui';
import { deleteAccount, signOut, useAuth } from '@/lib/auth';
import { ACTIVITY, bmiOf, GOALS, parseKey, WEEKDAY_SHORT, weightTrend, type Profile } from '@/lib/health';
import { insights, loggingStreak, weekSummary } from '@/lib/insights';
import { latestWeight, useStore } from '@/lib/store';
import { C, S } from '@/lib/theme';

export default function ProfileScreen() {
  const state = useStore();
  const profile = state.profile;
  // Signing out clears the profile a moment before the app leaves this screen.
  if (!profile) return null;
  return <ProfileContent state={state} profile={profile} />;
}

function ProfileContent({ state, profile }: { state: ReturnType<typeof useStore.getState>; profile: Profile }) {
  const currentWeight = latestWeight(state);
  const data = { ...state, profile, currentWeight };
  const week = weekSummary(data);
  const tips = insights(data, week);
  const streak = loggingStreak(state.meals);
  const bmi = bmiOf(currentWeight, profile.heightCm);
  const toGoal = Math.round((currentWeight - profile.goalWeightKg) * 10) / 10;
  const startToGoal = Math.abs(profile.startWeightKg - profile.goalWeightKg);
  const goalProgress = startToGoal ? Math.min(1, Math.max(0, Math.abs(profile.startWeightKg - currentWeight) / startToGoal)) : 1;
  const trend = weightTrend(state.weights.slice(-60));
  const scoreColor = week.score >= 75 ? C.mint : week.score >= 50 ? C.peach : C.rose;
  const label = (d: string) => WEEKDAY_SHORT[parseKey(d).getDay()];

  return (
    <Screen>
      <Row gap={S.md}>
        <View style={styles.avatar}>
          <Text style={{ color: C.white, fontSize: 24, fontWeight: '700' }}>{profile.name.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: '700', color: C.text }}>{profile.name}</Text>
          <T soft small>
            {profile.age} yrs · {profile.heightCm} cm · {GOALS[profile.goal].label} · {ACTIVITY[profile.activity].label}
          </T>
        </View>
      </Row>
      <Button label="Edit my details" variant="secondary" icon="create-outline" onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })} />

      <Card>
        <Row gap={S.lg}>
          <Ring value={week.score} max={100} size={104} stroke={11} center={String(week.score)} sub="this week" color={scoreColor} track={C.bg} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Your TrueBite score</Text>
            <T soft small>
              Logging, calories on target, protein, movement, water and supplements from the last 7 days.
            </T>
            <Row gap={6}>
              <Ionicons name="flame" size={16} color={C.peach} />
              <Text style={{ fontSize: 13, color: C.peachDark, fontWeight: '600' }}>{streak}-day logging streak</Text>
            </Row>
          </View>
        </Row>
      </Card>

      <Row>
        <Stat label="BMI" value={String(bmi.value)} sub={bmi.label} tint={C.skySoft} color={C.skyDark} />
        <Stat label="To goal" value={profile.goalWeightKg === profile.startWeightKg ? '—' : `${Math.abs(toGoal)} kg`} sub={`${Math.round(goalProgress * 100)}% of the way`} tint={C.mintSoft} color={C.mintDark} />
        <Stat label="Workouts" value={String(week.workoutsCount)} sub="last 7 days" tint={C.roseSoft} color={C.roseDark} />
      </Row>
      <Row>
        <Stat label="Avg calories" value={week.avgKcal.toLocaleString()} sub={`target ${week.goal.kcal.toLocaleString()}`} tint={C.peachSoft} color={C.peachDark} />
        <Stat label="Avg protein" value={`${week.avgProtein} g`} sub={`target ${week.goal.protein} g`} tint={C.lavenderSoft} color={C.lavenderDark} />
        <Stat label="Avg steps" value={week.avgSteps.toLocaleString()} sub={`goal ${profile.stepGoal.toLocaleString()}`} tint={C.mintSoft} color={C.mintDark} />
      </Row>

      <SectionTitle>Insights</SectionTitle>
      <Card tint={C.lavenderSoft}>
        {tips.map((t) => (
          <Row key={t} style={{ alignItems: 'flex-start' }}>
            <Ionicons name="sparkles" size={15} color={C.lavenderDark} style={{ marginTop: 3 }} />
            <Text style={{ color: C.lavenderDark, fontSize: 14, flex: 1, lineHeight: 20 }}>{t}</Text>
          </Row>
        ))}
      </Card>

      <SectionTitle>Calories, last 7 days</SectionTitle>
      <Card>
        <Bars data={week.byDay.map((d) => ({ label: label(d.date), value: d.kcal }))} target={week.goal.kcal} />
        <T soft small>
          Dashed line is your {week.goal.kcal.toLocaleString()} kcal target. Orange bars are over it. {week.onTarget} of {week.loggedDays} logged days were on target.
        </T>
      </Card>

      <SectionTitle>Protein, last 7 days</SectionTitle>
      <Card>
        <Bars data={week.byDay.map((d) => ({ label: label(d.date), value: d.protein }))} target={week.goal.protein} color={C.mint} overColor={C.mintDark} />
      </Card>

      {trend.length > 1 ? (
        <>
          <SectionTitle>Weight journey</SectionTitle>
          <Card>
            <WeightChart
              goal={profile.goalWeightKg !== profile.startWeightKg ? profile.goalWeightKg : undefined}
              points={trend.map((p) => ({ label: `${parseKey(p.date).getDate()}/${parseKey(p.date).getMonth() + 1}`, value: p.kg, trend: p.trend }))}
            />
            <T soft small>
              Started at {profile.startWeightKg} kg · now {currentWeight} kg · trend {trend[trend.length - 1].trend} kg
            </T>
          </Card>
        </>
      ) : null}

      <SectionTitle>Account</SectionTitle>
      <AccountCard />
    </Screen>
  );
}

function AccountCard() {
  const email = useAuth((s) => s.session?.user.email);
  const lastSyncedAt = useAuth((s) => s.lastSyncedAt);
  const syncError = useAuth((s) => s.syncError);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
      setBusy(false);
    }
  }

  return (
    <Card>
      <Row>
        <Ionicons name="person-circle" size={22} color={C.rose} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{email}</Text>
          <Text style={{ fontSize: 12, color: syncError ? C.peachDark : C.textSoft }}>
            {syncError
              ? "Not synced yet. Your changes are safe on this phone and will upload when you're back online."
              : lastSyncedAt
                ? `Backed up ${timeAgo(lastSyncedAt)}`
                : 'Backing up…'}
          </Text>
        </View>
        <Ionicons name={syncError ? 'cloud-offline-outline' : 'cloud-done-outline'} size={20} color={syncError ? C.peach : C.mint} />
      </Row>
      <Row style={{ alignItems: 'flex-start' }}>
        <Ionicons name="lock-closed" size={14} color={C.mintDark} style={{ marginTop: 2 }} />
        <T soft small style={{ flex: 1 }}>
          Only you can see your data. No ads, and nothing is sold. Food data comes from USDA FoodData Central.
        </T>
      </Row>
      <Button label="Sign out" variant="secondary" icon="log-out-outline" onPress={() => run(signOut)} disabled={busy} />
      {confirmDelete ? (
        <>
          <Text style={{ color: C.danger, fontSize: 13 }}>
            This permanently deletes your account and all your data: profile, meals, weights, supplements and reminders. It
            can&apos;t be undone.
          </Text>
          <Row>
            <Button label="Cancel" variant="secondary" onPress={() => setConfirmDelete(false)} style={{ flex: 1 }} disabled={busy} />
            <Button label={busy ? 'Deleting…' : 'Delete account'} variant="danger" onPress={() => run(deleteAccount)} style={{ flex: 1 }} disabled={busy} />
          </Row>
        </>
      ) : (
        <Button label="Delete my account" variant="ghost" color={C.danger} icon="trash-outline" onPress={() => setConfirmDelete(true)} />
      )}
      {error ? <Text style={{ color: C.danger, fontSize: 13 }}>{error}</Text> : null}
    </Card>
  );
}

function timeAgo(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}

const styles = StyleSheet.create({
  avatar: { width: 58, height: 58, borderRadius: 29, backgroundColor: C.rose, alignItems: 'center', justifyContent: 'center' },
});

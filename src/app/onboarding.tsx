import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Ring } from '@/components/charts';
import { Button, Card, Chip, Field, H1, Progress, Row, Screen, Stepper, T } from '@/components/ui';
import { ACTIVITY, addDays, dateKey, daysBetween, GOALS, isTeen, targets, type Activity, type Goal, type Profile, type Sex } from '@/lib/health';
import { latestWeight, useStore } from '@/lib/store';
import { C, R, S } from '@/lib/theme';

const STEPS = ['Welcome', 'About you', 'Your goal', 'Activity', 'Your cycle', 'Your plan'] as const;

export default function Onboarding() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const existing = useStore((s) => s.profile);
  const current = useStore((s) => latestWeight(s));
  const setProfile = useStore((s) => s.setProfile);
  const logWeight = useStore((s) => s.logWeight);
  const editing = edit === '1' && !!existing;

  const [step, setStep] = useState(editing ? 1 : 0);
  const [error, setError] = useState('');
  const [name, setName] = useState(existing?.name ?? '');
  const [sex, setSex] = useState<Sex>(existing?.sex ?? 'female');
  const [age, setAge] = useState(existing?.age ?? 25);
  const [height, setHeight] = useState(existing ? String(existing.heightCm) : '');
  const [weight, setWeight] = useState(existing ? String(current) : '');
  const [goal, setGoal] = useState<Goal>(existing?.goal ?? 'lose');
  const [goalWeight, setGoalWeight] = useState(existing ? String(existing.goalWeightKg) : '');
  const [pace, setPace] = useState(existing?.paceKgPerWeek ?? 0.5);
  const [activity, setActivity] = useState<Activity>(existing?.activity ?? 'light');
  const [stepGoal, setStepGoal] = useState(existing?.stepGoal ?? 8000);
  const [cycleTracking, setCycleTracking] = useState(existing?.cycleTracking ?? true);
  const [periodDaysAgo, setPeriodDaysAgo] = useState(
    existing?.lastPeriodStart ? Math.max(0, daysBetween(existing.lastPeriodStart, dateKey())) : 10,
  );
  const [cycleLength, setCycleLength] = useState(existing?.cycleLength ?? 28);

  const teen = isTeen({ age });
  const skipCycle = sex !== 'female';

  const draft: Profile = useMemo(
    () => ({
      name: name.trim(),
      sex,
      age,
      heightCm: Number(height) || 0,
      startWeightKg: existing?.startWeightKg ?? (Number(weight) || 0),
      goalWeightKg: goal === 'lose' || goal === 'gain' ? Number(goalWeight) || Number(weight) || 0 : Number(weight) || 0,
      goal: teen && goal === 'lose' ? 'maintain' : goal,
      paceKgPerWeek: pace,
      activity,
      stepGoal,
      waterGoal: existing?.waterGoal ?? 8,
      cycleTracking: sex === 'female' && cycleTracking,
      lastPeriodStart: sex === 'female' && cycleTracking ? addDays(dateKey(), -periodDaysAgo) : undefined,
      cycleLength,
      createdAt: existing?.createdAt ?? dateKey(),
    }),
    [name, sex, age, height, weight, goal, goalWeight, pace, activity, stepGoal, cycleTracking, periodDaysAgo, cycleLength, existing, teen],
  );

  function validate(): string {
    if (step === 0 && !name.trim()) return 'Enter your name to continue.';
    if (step === 1) {
      const h = Number(height);
      const w = Number(weight);
      if (!h || h < 100 || h > 230) return 'Enter your height in cm (100 to 230).';
      if (!w || w < 30 || w > 300) return 'Enter your weight in kg (30 to 300).';
    }
    if (step === 2 && (goal === 'lose' || goal === 'gain') && !teen) {
      const g = Number(goalWeight);
      const w = Number(weight);
      if (!g || g < 30 || g > 300) return 'Enter a goal weight in kg.';
      if (goal === 'lose' && g >= w) return 'Your goal weight should be lower than your current weight.';
      if (goal === 'gain' && g <= w) return 'Your goal weight should be higher than your current weight.';
    }
    return '';
  }

  function next() {
    const e = validate();
    setError(e);
    if (e) return;
    if (step === 1 && teen && goal === 'lose') setGoal('maintain');
    let n = step + 1;
    if (STEPS[n] === 'Your cycle' && skipCycle) n++;
    setStep(n);
  }
  function back() {
    setError('');
    let n = step - 1;
    if (STEPS[n] === 'Your cycle' && skipCycle) n--;
    if (n < (editing ? 1 : 0)) {
      if (editing) router.back();
      return;
    }
    setStep(n);
  }

  function finish() {
    setProfile(draft);
    if (editing && Number(weight) !== current) logWeight(Number(weight));
    if (editing) router.back();
    else router.replace('/');
  }

  const plan = step === 5 ? targets(draft, Number(weight) || draft.startWeightKg) : undefined;

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        {step > (editing ? 1 : 0) || editing ? (
          <Pressable onPress={back} accessibilityLabel="Back" hitSlop={10}>
            <Ionicons name="chevron-back" size={24} color={C.text} />
          </Pressable>
        ) : (
          <View style={{ width: 24 }} />
        )}
        <Text style={{ color: C.textSoft, fontSize: 13 }}>
          {STEPS[step]} · {step + 1} of {STEPS.length}
        </Text>
        <View style={{ width: 24 }} />
      </Row>
      <Progress value={(step + 1) / STEPS.length} />

      {step === 0 && (
        <View style={{ gap: S.lg, marginTop: S.xl }}>
          <View style={styles.logo}>
            <Ionicons name="leaf" size={38} color={C.white} />
          </View>
          <H1 style={{ textAlign: 'center', fontSize: 30 }}>Welcome to TrueBite</H1>
          <T soft style={{ textAlign: 'center' }}>
            The honest food tracker. Describe what you ate in your own words, and get calories and protein you can
            actually trust.
          </T>
          <Card tint={C.roseSoft}>
            {[
              ['chatbubble-ellipses', 'Log meals by typing them like a message'],
              ['water', 'We ask about hidden oil, dressing and sugar'],
              ['flower', 'Cycle-aware weight tracking for women'],
              ['fitness', 'Steps, gym and supplement reminders'],
            ].map(([icon, text]) => (
              <Row key={text}>
                <Ionicons name={icon as 'leaf'} size={18} color={C.roseDark} />
                <T style={{ color: C.roseDark, flex: 1 }}>{text}</T>
              </Row>
            ))}
          </Card>
          <Field label="What should we call you?" value={name} onChangeText={setName} placeholder="Sara" autoFocus />
        </View>
      )}

      {step === 1 && (
        <View style={{ gap: S.lg }}>
          <H1>{editing ? 'Your details' : `Nice to meet you, ${name.split(' ')[0]}`}</H1>
          <T soft>This lets us work out how much energy your body needs. It is saved to your account.</T>
          <Card>
            <T soft small>
              I am a
            </T>
            <Row>
              <Chip label="Woman" icon="female" active={sex === 'female'} onPress={() => setSex('female')} />
              <Chip label="Man" icon="male" active={sex === 'male'} onPress={() => setSex('male')} />
            </Row>
            <Row style={{ justifyContent: 'space-between' }}>
              <T>Age</T>
              <Stepper value={age} onChange={setAge} min={13} max={90} />
            </Row>
            <Row gap={S.md}>
              <Field label="Height" suffix="cm" keyboardType="numeric" value={height} onChangeText={setHeight} placeholder="165" />
              <Field label={editing ? 'Current weight' : 'Weight'} suffix="kg" keyboardType="decimal-pad" value={weight} onChangeText={setWeight} placeholder="68" />
            </Row>
          </Card>
          {teen ? (
            <Card tint={C.lavenderSoft}>
              <T style={{ color: C.lavenderDark }}>
                You&apos;re still growing, so TrueBite will focus on eating well, protein and staying active, not on
                cutting calories.
              </T>
            </Card>
          ) : null}
        </View>
      )}

      {step === 2 && (
        <View style={{ gap: S.lg }}>
          <H1>What&apos;s your goal?</H1>
          <View style={{ gap: S.sm }}>
            {(Object.keys(GOALS) as Goal[])
              .filter((g) => !(teen && g === 'lose'))
              .map((g) => (
                <OptionCard key={g} title={GOALS[g].label} hint={GOALS[g].hint} active={goal === g} onPress={() => setGoal(g)} />
              ))}
          </View>
          {(goal === 'lose' || goal === 'gain') && !teen ? (
            <Card>
              <Field label="Goal weight" suffix="kg" keyboardType="decimal-pad" value={goalWeight} onChangeText={setGoalWeight} placeholder={goal === 'lose' ? '60' : '62'} />
              {goal === 'lose' ? (
                <>
                  <T soft small>
                    Pace per week
                  </T>
                  <Row>
                    {[0.25, 0.5, 0.75].map((p) => (
                      <Chip key={p} label={`${p} kg${p === 0.5 ? ' (best)' : ''}`} active={pace === p} onPress={() => setPace(p)} />
                    ))}
                  </Row>
                </>
              ) : null}
            </Card>
          ) : null}
        </View>
      )}

      {step === 3 && (
        <View style={{ gap: S.lg }}>
          <H1>How active are you?</H1>
          <View style={{ gap: S.sm }}>
            {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
              <OptionCard key={a} title={ACTIVITY[a].label} hint={ACTIVITY[a].hint} active={activity === a} onPress={() => setActivity(a)} />
            ))}
          </View>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <T>Daily step goal</T>
              <Stepper value={stepGoal} onChange={setStepGoal} step={1000} min={2000} max={30000} format={(v) => v.toLocaleString()} />
            </Row>
          </Card>
        </View>
      )}

      {step === 4 && (
        <View style={{ gap: S.lg }}>
          <H1>Your cycle</H1>
          <T soft>
            Weight can swing 1 to 2 kg across your cycle because of water, not fat. If you track it, TrueBite can tell
            the difference so the scale doesn&apos;t discourage you.
          </T>
          <Row>
            <Chip label="Track my cycle" icon="flower" active={cycleTracking} onPress={() => setCycleTracking(true)} />
            <Chip label="Skip" active={!cycleTracking} onPress={() => setCycleTracking(false)} />
          </Row>
          {cycleTracking ? (
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <T style={{ flex: 1 }}>Last period started</T>
                <Stepper value={periodDaysAgo} onChange={setPeriodDaysAgo} min={0} max={60} format={(v) => (v === 0 ? 'Today' : `${v}d ago`)} />
              </Row>
              <Row style={{ justifyContent: 'space-between' }}>
                <T style={{ flex: 1 }}>Cycle length</T>
                <Stepper value={cycleLength} onChange={setCycleLength} min={21} max={40} format={(v) => `${v} days`} />
              </Row>
            </Card>
          ) : null}
        </View>
      )}

      {step === 5 && plan && (
        <View style={{ gap: S.lg }}>
          <H1>Your daily plan</H1>
          <Card>
            <Row style={{ justifyContent: 'space-around' }}>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Ring value={1} max={1} center={plan.kcal.toLocaleString()} sub="kcal" color={C.rose} />
                <T soft small>
                  Calories
                </T>
              </View>
              <View style={{ alignItems: 'center', gap: 6 }}>
                <Ring value={1} max={1} center={`${plan.protein} g`} sub="protein" color={C.mint} track={C.mintSoft} />
                <T soft small>
                  Protein
                </T>
              </View>
            </Row>
            <Row style={{ justifyContent: 'space-around' }}>
              <T soft small>Carbs {plan.carbs} g</T>
              <T soft small>Fat {plan.fat} g</T>
              <T soft small>Burn ~{plan.tdee.toLocaleString()} kcal</T>
            </Row>
          </Card>
          {plan.note ? (
            <Card tint={C.lavenderSoft}>
              <T style={{ color: C.lavenderDark }}>{plan.note}</T>
            </Card>
          ) : null}
          {draft.goal === 'lose' ? (
            <Card tint={C.mintSoft}>
              <T style={{ color: C.mintDark }}>
                At {pace} kg a week you could reach {draft.goalWeightKg} kg in about{' '}
                {Math.max(1, Math.ceil((Number(weight) - draft.goalWeightKg) / pace))} weeks. Slow and steady keeps it
                off.
              </T>
            </Card>
          ) : null}
          <T soft small>
            These targets are estimates from the Mifflin-St Jeor formula, not medical advice. TrueBite adjusts them as
            your weight changes.
          </T>
        </View>
      )}

      {error ? <Text style={{ color: C.danger, fontSize: 14 }}>{error}</Text> : null}

      <View style={{ marginTop: S.md }}>
        {step < 5 ? (
          <Button label="Continue" onPress={next} icon="arrow-forward" />
        ) : (
          <Button label={editing ? 'Save changes' : 'Start tracking'} onPress={finish} icon="checkmark" />
        )}
      </View>
    </Screen>
  );
}

function OptionCard({ title, hint, active, onPress }: { title: string; hint: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      style={[styles.option, active && { borderColor: C.rose, backgroundColor: C.roseSoft }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: active ? C.roseDark : C.text }}>{title}</Text>
        <Text style={{ fontSize: 13, color: C.textSoft, marginTop: 2 }}>{hint}</Text>
      </View>
      <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={22} color={active ? C.rose : C.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  logo: { width: 76, height: 76, borderRadius: 26, backgroundColor: C.rose, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', padding: S.lg, borderRadius: R.md, borderWidth: 1.5, borderColor: C.border, backgroundColor: C.card },
});

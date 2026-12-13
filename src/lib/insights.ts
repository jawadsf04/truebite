// Weekly analysis for the profile page: a single score plus plain-language insights.
import { addDays, dateKey, lastNDays, parseKey, targets, type Profile } from './health';
import { totals } from './parser';
import type { Meal, MealType, Supplement } from './store';

type Data = {
  profile: Profile;
  meals: Meal[];
  weights: { date: string; kg: number }[];
  water: Record<string, number>;
  steps: Record<string, number>;
  workouts: Record<string, string>;
  supplements: Supplement[];
  supplementLog: Record<string, string[]>;
  currentWeight: number;
};

export type DaySummary = { date: string; kcal: number; protein: number; logged: boolean };

export function weekSummary(d: Data) {
  const goal = targets(d.profile, d.currentWeight);
  const days = lastNDays(7);
  const byDay: DaySummary[] = days.map((date) => {
    const list = d.meals.filter((m) => m.date === date);
    const t = totals(list.flatMap((m) => m.items));
    return { date, kcal: Math.round(t.kcal), protein: Math.round(t.protein), logged: list.length > 0 };
  });
  const logged = byDay.filter((x) => x.logged);
  const avgKcal = logged.length ? Math.round(logged.reduce((a, b) => a + b.kcal, 0) / logged.length) : 0;
  const avgProtein = logged.length ? Math.round(logged.reduce((a, b) => a + b.protein, 0) / logged.length) : 0;
  const onTarget = logged.filter((x) => Math.abs(x.kcal - goal.kcal) <= goal.kcal * 0.1).length;
  const proteinHit = logged.filter((x) => x.protein >= goal.protein * 0.9).length;
  const workoutsCount = days.filter((x) => d.workouts[x]).length;
  const avgSteps = Math.round(days.reduce((a, x) => a + (d.steps[x] ?? 0), 0) / 7);
  const avgWater = Math.round((days.reduce((a, x) => a + (d.water[x] ?? 0), 0) / 7) * 10) / 10;
  const suppDue = d.supplements.length * 7;
  const suppTaken = days.reduce((a, x) => a + (d.supplementLog[x] ?? []).filter((id) => d.supplements.some((s) => s.id === id)).length, 0);
  const suppRate = suppDue ? suppTaken / suppDue : undefined;

  // Score out of 100: logging, calories, protein, movement, water, supplements.
  const parts = [
    { w: 20, v: logged.length / 7 },
    { w: 20, v: logged.length ? onTarget / logged.length : 0 },
    { w: 20, v: logged.length ? proteinHit / logged.length : 0 },
    { w: 15, v: Math.min(1, workoutsCount / 3) * 0.5 + Math.min(1, avgSteps / d.profile.stepGoal) * 0.5 },
    { w: 10, v: Math.min(1, avgWater / d.profile.waterGoal) },
    ...(suppRate !== undefined ? [{ w: 15, v: suppRate }] : []),
  ];
  const totalW = parts.reduce((a, p) => a + p.w, 0);
  const score = Math.round((parts.reduce((a, p) => a + p.w * p.v, 0) / totalW) * 100);

  return { goal, byDay, avgKcal, avgProtein, onTarget, proteinHit, loggedDays: logged.length, workoutsCount, avgSteps, avgWater, suppRate, score };
}

export function loggingStreak(meals: Meal[]) {
  const set = new Set(meals.map((m) => m.date));
  let day = dateKey();
  if (!set.has(day)) day = addDays(day, -1);
  let n = 0;
  while (set.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}

export function insights(d: Data, w: ReturnType<typeof weekSummary>): string[] {
  const out: string[] = [];
  const recentMeals = d.meals.filter((m) => m.date >= addDays(dateKey(), -13));

  if (w.loggedDays === 0) return ['Log your meals for a few days and your personal insights will appear here.'];

  out.push(`You hit your protein goal on ${w.proteinHit} of ${w.loggedDays} logged days this week.`);

  // Lowest-protein meal
  const byType: Partial<Record<MealType, number[]>> = {};
  for (const m of recentMeals) (byType[m.type] ??= []).push(totals(m.items).protein);
  const avgs = (Object.entries(byType) as [MealType, number[]][])
    .filter(([, v]) => v.length >= 2)
    .map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length] as const)
    .sort((a, b) => a[1] - b[1]);
  if (avgs.length >= 2 && avgs[0][1] < 20) {
    out.push(`${avgs[0][0][0].toUpperCase() + avgs[0][0].slice(1)} is your lowest-protein meal (about ${Math.round(avgs[0][1])} g). Adding eggs, Greek yogurt or labneh is an easy win.`);
  }

  // Weekend vs weekday calories
  const daily = new Map<string, number>();
  for (const m of recentMeals) daily.set(m.date, (daily.get(m.date) ?? 0) + totals(m.items).kcal);
  const wkend: number[] = [];
  const wkday: number[] = [];
  daily.forEach((kcal, date) => ([0, 5, 6].includes(parseKey(date).getDay()) ? wkend : wkday).push(kcal));
  if (wkend.length >= 1 && wkday.length >= 2) {
    const a = wkend.reduce((x, y) => x + y, 0) / wkend.length;
    const b = wkday.reduce((x, y) => x + y, 0) / wkday.length;
    const diff = Math.round(((a - b) / b) * 100);
    if (diff >= 15) out.push(`You eat about ${diff}% more on Fri to Sun than on weekdays. Planning one weekend meal ahead can balance it.`);
  }

  // Hidden calories caught
  const hidden = recentMeals.flatMap((m) => m.items).filter((i) => i.note?.startsWith('for the'));
  if (hidden.length) {
    const kcal = Math.round(hidden.reduce((a, i) => a + (i.per100.kcal * i.grams) / 100, 0));
    out.push(`The hidden-calorie check caught ${kcal.toLocaleString()} kcal of oil, dressing and sugar in the last 2 weeks that other apps would have missed.`);
  }

  // Weight pace
  const ws = d.weights;
  if (ws.length >= 2) {
    const first = ws.find((x) => x.date >= addDays(dateKey(), -28)) ?? ws[0];
    const last = ws[ws.length - 1];
    const weeks = Math.max(1, (parseKey(last.date).getTime() - parseKey(first.date).getTime()) / (7 * 86400000));
    const rate = Math.round(((last.kg - first.kg) / weeks) * 100) / 100;
    if (d.profile.goal === 'lose' && rate < 0) out.push(`You're losing about ${Math.abs(rate)} kg a week. That's a healthy, sustainable pace.`);
    else if (d.profile.goal === 'lose' && rate >= 0 && weeks >= 2) out.push('Your weight is steady. Check portions on high-calorie days, and remember cycle water weight can hide progress.');
  }

  if (w.workoutsCount >= 3) out.push(`${w.workoutsCount} workouts this week. Strong work!`);
  else if (w.workoutsCount > 0) out.push(`${w.workoutsCount} workout${w.workoutsCount > 1 ? 's' : ''} this week. One more gets you to 3.`);

  if (w.suppRate !== undefined && w.suppRate < 0.8) out.push(`You took ${Math.round(w.suppRate * 100)}% of your supplements this week. Turning on reminders helps.`);
  return out;
}

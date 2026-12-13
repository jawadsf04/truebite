// Body math: calorie and protein targets, BMI, weight trend, and cycle phase.

export type Sex = 'female' | 'male';
export type Goal = 'lose' | 'maintain' | 'tone' | 'gain';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'very';

export type Profile = {
  name: string;
  sex: Sex;
  age: number;
  heightCm: number;
  startWeightKg: number;
  goalWeightKg: number;
  goal: Goal;
  paceKgPerWeek: number; // 0.25 / 0.5 / 0.75
  activity: Activity;
  stepGoal: number;
  waterGoal: number; // glasses
  cycleTracking: boolean;
  lastPeriodStart?: string; // YYYY-MM-DD
  cycleLength: number;
  createdAt: string;
};

export const ACTIVITY: Record<Activity, { label: string; hint: string; factor: number }> = {
  sedentary: { label: 'Mostly sitting', hint: 'Desk job, little exercise', factor: 1.2 },
  light: { label: 'Lightly active', hint: 'Walks, 1 to 2 workouts a week', factor: 1.375 },
  moderate: { label: 'Active', hint: '3 to 4 workouts a week', factor: 1.55 },
  active: { label: 'Very active', hint: '5 or more workouts a week', factor: 1.725 },
  very: { label: 'Athlete', hint: 'Hard training every day', factor: 1.9 },
};

export const GOALS: Record<Goal, { label: string; hint: string }> = {
  lose: { label: 'Lose weight', hint: 'Slow, steady fat loss' },
  tone: { label: 'Tone up', hint: 'Keep weight, build strength' },
  maintain: { label: 'Eat healthier', hint: 'Balanced and energized' },
  gain: { label: 'Gain weight', hint: 'Build muscle and strength' },
};

export const isTeen = (p: Pick<Profile, 'age'>) => p.age < 18;

// Mifflin-St Jeor
export function bmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm'>, weightKg: number) {
  const base = 10 * weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'female' ? base - 161 : base + 5;
}

export type Targets = {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  tdee: number;
  note?: string;
};

export function targets(p: Profile, currentWeightKg: number): Targets {
  const tdee = bmr(p, currentWeightKg) * ACTIVITY[p.activity].factor;
  let kcal = tdee;
  let note: string | undefined;
  const teen = isTeen(p);

  if (p.goal === 'lose' && !teen) {
    kcal = tdee - (p.paceKgPerWeek * 7700) / 7;
    const floor = p.sex === 'female' ? 1200 : 1500;
    if (kcal < floor) {
      kcal = floor;
      note = `Set to the safe minimum of ${floor} kcal. Try a slower pace or more activity.`;
    }
  } else if (p.goal === 'gain') {
    kcal = tdee + 300;
  } else if (p.goal === 'lose' && teen) {
    note = 'Under 18, TrueBite focuses on healthy eating and strength, not calorie cutting.';
  }

  const perKg = teen ? 1.2 : p.goal === 'maintain' ? 1.2 : 1.6;
  // For higher body weights, base protein on goal weight so the target stays realistic.
  const bmi = currentWeightKg / (p.heightCm / 100) ** 2;
  const proteinWeight = bmi > 30 ? Math.max(p.goalWeightKg, currentWeightKg * 0.8) : currentWeightKg;
  const protein = Math.round(proteinWeight * perKg);
  const fat = Math.round((kcal * 0.28) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal: Math.round(kcal / 10) * 10, protein, carbs, fat, tdee: Math.round(tdee), note };
}

export function bmiOf(weightKg: number, heightCm: number) {
  const v = weightKg / (heightCm / 100) ** 2;
  const label = v < 18.5 ? 'Below range' : v < 25 ? 'Healthy range' : v < 30 ? 'Above range' : 'High';
  return { value: Math.round(v * 10) / 10, label };
}

// Exponentially smoothed weight trend: shows the "true" direction under daily water swings.
export function weightTrend(points: { date: string; kg: number }[]) {
  const out: { date: string; kg: number; trend: number }[] = [];
  let t: number | undefined;
  for (const pt of points) {
    t = t === undefined ? pt.kg : t + 0.25 * (pt.kg - t);
    out.push({ ...pt, trend: Math.round(t * 10) / 10 });
  }
  return out;
}

// ----- Dates -----
export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseKey(k: string) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(k: string, n: number) {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function lastNDays(n: number, end = dateKey()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

export function daysBetween(a: string, b: string) {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ----- Cycle -----
export type CyclePhase = {
  day: number;
  name: 'Period' | 'Follicular' | 'Ovulation' | 'Luteal';
  tip: string;
  waterRetention: boolean;
};

export function cyclePhase(p: Profile, on = dateKey()): CyclePhase | undefined {
  if (!p.cycleTracking || !p.lastPeriodStart) return undefined;
  const len = p.cycleLength || 28;
  const diff = daysBetween(p.lastPeriodStart, on);
  if (diff < 0) return undefined;
  const day = (diff % len) + 1;
  const ovulation = len - 14;
  if (day <= 5)
    return {
      day,
      name: 'Period',
      tip: 'Iron-rich foods help: lentils, spinach, red meat. A small scale jump now is normal water weight.',
      waterRetention: true,
    };
  if (day < ovulation - 1)
    return { day, name: 'Follicular', tip: 'Energy is usually higher. A great week for strength workouts.', waterRetention: false };
  if (day <= ovulation + 1)
    return { day, name: 'Ovulation', tip: 'Peak energy for many women. Keep protein up after training.', waterRetention: false };
  return {
    day,
    name: 'Luteal',
    tip: 'Appetite can rise by 100 to 300 kcal. Extra protein and fiber help, and bloating is normal.',
    waterRetention: day > len - 7,
  };
}

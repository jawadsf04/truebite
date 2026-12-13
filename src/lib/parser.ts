// Turns "2 eggs fried, a slice of toast with butter and a latte" into weighed food items,
// plus "hidden calorie" questions about oil, dressing and sugar that a photo can't see.
import { FOOD_BY_ID, FOODS, type Food } from './foods';

export type Confidence = 'high' | 'good' | 'rough';

export type MealItem = {
  key: string;
  name: string;
  grams: number;
  per100: { kcal: number; p: number; c: number; f: number };
  source: 'usda' | 'estimate' | 'custom';
  confidence: Confidence;
  amountLabel: string; // "2 pieces", "1 cup"
  note?: string; // "for the eggs"
};

export type HiddenOption = { label: string; grams: number };
export type HiddenQuestion = {
  id: string;
  kind: 'oil' | 'dressing' | 'sugar';
  forItem: string;
  title: string;
  hint: string;
  options: HiddenOption[];
  selected: number;
};

export type ParseResult = { items: MealItem[]; questions: HiddenQuestion[]; unmatched: string[] };

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, half: 0.5, quarter: 0.25, few: 3, some: 1,
};

// unit word -> canonical unit
const UNIT_WORDS: Record<string, string> = {
  cup: 'cup', cups: 'cup', tbsp: 'tbsp', tablespoon: 'tbsp', tablespoons: 'tbsp', tbs: 'tbsp',
  tsp: 'tsp', teaspoon: 'tsp', teaspoons: 'tsp', slice: 'slice', slices: 'slice',
  piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', scoop: 'scoop', scoops: 'scoop',
  glass: 'glass', glasses: 'glass', can: 'can', cans: 'can', tin: 'can', bowl: 'bowl', bowls: 'bowl',
  plate: 'plate', plates: 'plate', serving: 'serving', servings: 'serving', portion: 'serving',
  handful: 'handful', handfuls: 'handful', bar: 'bar', bars: 'bar', square: 'square', squares: 'square',
  shot: 'shot', shots: 'shot', bottle: 'bottle', bottles: 'bottle', patty: 'patty', patties: 'patty',
  fillet: 'fillet', fillets: 'fillet', sandwich: 'sandwich', sandwiches: 'sandwich', cube: 'cube',
  cubes: 'cube', bag: 'bag', bags: 'bag', loaf: 'loaf', small: 'small', medium: 'medium', large: 'large',
};

const OIL_WORDS = /\b(fried|pan[- ]fried|stir[- ]fried|sauteed|sautéed|scrambled|omelette|omelet|roasted in oil|cooked in oil)\b/;
const NO_OIL_WORDS = /\b(grilled|boiled|baked|steamed|poached|air[- ]fried|raw|no oil)\b/;

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Pre-compile alias regexes, longest alias first so "chicken breast" beats "chicken".
const ALIAS_INDEX: { re: RegExp; len: number; food: Food }[] = FOODS.flatMap((fd) =>
  fd.aliases.map((a) => ({ re: new RegExp(`\\b${escapeRe(a)}(s|es)?\\b`), len: a.length, food: fd })),
).sort((a, b) => b.len - a.len);

function matchFood(text: string): Food | undefined {
  for (const entry of ALIAS_INDEX) if (entry.re.test(text)) return entry.food;
  return undefined;
}

function splitChunks(input: string): string[] {
  const norm = input
    .toLowerCase()
    .replace(/½/g, ' 0.5 ')
    .replace(/¼/g, ' 0.25 ')
    .replace(/&/g, ' and ')
    .replace(/[!?()"]/g, ' ');
  const first = norm.split(/,|;|\n|\+|\band\b|\bplus\b|\bthen\b|\balso\b/);
  const out: string[] = [];
  for (const raw of first) {
    const chunk = raw.trim();
    if (!chunk) continue;
    // Split "toast with butter", but keep "latte with oat milk" together.
    if (/\bwith\b/.test(chunk)) {
      const whole = matchFood(chunk);
      const [left, ...rest] = chunk.split(/\bwith\b/);
      const leftFood = matchFood(left);
      const keep =
        (whole && whole.aliases.some((a) => a.includes(' with ') && chunk.includes(a))) ||
        leftFood?.kind === 'coffee' ||
        leftFood?.kind === 'tea';
      if (!keep) {
        out.push(left.trim(), ...rest.map((r) => r.trim()).filter(Boolean));
        continue;
      }
    }
    out.push(chunk);
  }
  return out.filter((c) => c && !/^(i had|i ate|for|of|some|my)$/.test(c));
}

function readQuantity(raw: string): number | undefined {
  const chunk = raw.replace(/\d+(?:\.\d+)?\s*%/g, ' ');
  const frac = chunk.match(/(\d+)\s*\/\s*(\d+)/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const num = chunk.match(/(\d+(?:\.\d+)?)/);
  if (num) return Number(num[1]);
  for (const w of chunk.split(/\s+/)) if (w in NUMBER_WORDS) return NUMBER_WORDS[w];
  return undefined;
}

function plural(unit: string, qty: number) {
  if (qty === 1 || ['small', 'medium', 'large'].includes(unit)) return unit;
  if (unit === 'glass') return 'glasses';
  if (unit === 'patty') return 'patties';
  if (unit === 'sandwich') return 'sandwiches';
  return unit + 's';
}

function fmtQty(q: number) {
  if (q === 0.5) return '½';
  if (q === 0.25) return '¼';
  return String(Math.round(q * 100) / 100);
}

let keySeq = 0;
export const newKey = () => `${Date.now().toString(36)}_${(keySeq++).toString(36)}`;

export function itemFromFood(fd: Food, grams: number, amountLabel: string, confidence: Confidence, note?: string): MealItem {
  return {
    key: newKey(),
    name: fd.name,
    grams: Math.round(grams),
    per100: { kcal: fd.kcal, p: fd.p, c: fd.c, f: fd.f },
    source: fd.est ? 'estimate' : 'usda',
    confidence,
    amountLabel,
    note,
  };
}

export function parseMeal(input: string): ParseResult {
  const items: MealItem[] = [];
  const questions: HiddenQuestion[] = [];
  const unmatched: string[] = [];

  for (const chunk of splitChunks(input)) {
    let fd = matchFood(chunk);
    if (!fd) {
      unmatched.push(chunk);
      continue;
    }
    // "latte with oat milk" or "oat latte" variants
    if (fd.id === 'latte' && /\boat\b/.test(chunk)) fd = FOOD_BY_ID.oat_latte;

    let grams: number;
    let label: string;
    let confidence: Confidence;
    const qty = readQuantity(chunk) ?? 1;

    const metric = chunk.match(/(\d+(?:\.\d+)?)\s*(g|gr|grams?|kg|ml|l|oz|ounces?)\b/);
    if (metric) {
      const n = Number(metric[1]);
      const u = metric[2];
      grams = u === 'kg' || u === 'l' ? n * 1000 : u.startsWith('oz') || u.startsWith('ounce') ? n * 28.35 : n;
      label = `${n} ${u}`;
      confidence = 'high';
    } else {
      let unit: string | undefined;
      for (const w of chunk.split(/\s+/)) {
        if (UNIT_WORDS[w]) {
          unit = UNIT_WORDS[w];
          if (!['small', 'medium', 'large'].includes(unit) || fd.units[unit]) break;
        }
      }
      let size = 1;
      if (unit && ['small', 'large', 'medium'].includes(unit) && !fd.units[unit]) {
        size = unit === 'small' ? 0.75 : unit === 'large' ? 1.3 : 1;
        unit = undefined;
      }
      let unitGrams: number | undefined = unit ? fd.units[unit] : undefined;
      if (unit && !unitGrams) {
        if ((unit === 'bowl' || unit === 'plate') && fd.units.cup) unitGrams = fd.units.cup * 1.5;
        else if (unit === 'glass' && fd.units.cup) unitGrams = fd.units.cup;
        else if (unit === 'cup' && fd.units.glass) unitGrams = fd.units.glass;
      }
      if (unit && unitGrams) {
        grams = qty * unitGrams * size;
        label = `${fmtQty(qty)} ${plural(unit, qty)}`;
        confidence = 'good';
      } else {
        const d = fd.def;
        grams = qty * fd.units[d] * size;
        label = `${fmtQty(qty)} ${plural(d, qty)}`;
        const standardSize = ['piece', 'slice', 'can', 'bar', 'scoop', 'patty', 'square', 'sandwich', 'tsp', 'tbsp', 'glass'].includes(d);
        confidence = standardSize || fd.kind === 'coffee' || fd.kind === 'tea' ? 'good' : 'rough';
      }
      if (size !== 1) label = `${size < 1 ? 'small' : 'large'} · ${label}`;
    }

    const item = itemFromFood(fd, grams, label, confidence);
    items.push(item);

    // Hidden calorie questions
    if (OIL_WORDS.test(chunk) && !NO_OIL_WORDS.test(chunk) && fd.kind !== 'oil') {
      questions.push({
        id: newKey(),
        kind: 'oil',
        forItem: item.key,
        title: `How much oil for the ${fd.name.toLowerCase()}?`,
        hint: 'Oil is the #1 thing photo apps miss. It can add 0 to 240 kcal.',
        options: [
          { label: 'None / spray', grams: 0 },
          { label: '1 tsp', grams: 4.5 },
          { label: '1 tbsp', grams: 13.5 },
          { label: 'A lot', grams: 27 },
        ],
        selected: 1,
      });
    }
    if (fd.kind === 'salad' && !/\bno dressing|without dressing|plain\b/.test(chunk)) {
      questions.push({
        id: newKey(),
        kind: 'dressing',
        forItem: item.key,
        title: 'Any dressing on the salad?',
        hint: 'Oil-based dressings add about 120 kcal per tablespoon.',
        options: [
          { label: 'None', grams: 0 },
          { label: 'Light', grams: 7 },
          { label: '1 tbsp', grams: 13.5 },
          { label: 'Generous', grams: 27 },
        ],
        selected: 2,
      });
    }
    if ((fd.kind === 'coffee' || fd.kind === 'tea') && !/\b(no sugar|without sugar|sugar free|unsweetened|sugar)\b/.test(chunk)) {
      questions.push({
        id: newKey(),
        kind: 'sugar',
        forItem: item.key,
        title: `Sugar or syrup in the ${fd.name.toLowerCase()}?`,
        hint: 'Each teaspoon of sugar is about 16 kcal. A pump of syrup is about 20.',
        options: [
          { label: 'None', grams: 0 },
          { label: '1 tsp', grams: 4 },
          { label: '2 tsp', grams: 8 },
          { label: 'Syrup', grams: 15 },
        ],
        selected: 0,
      });
    }
  }
  return { items, questions, unmatched };
}

// Turns answered hidden questions into extra items (oil, dressing, sugar).
export function hiddenItems(questions: HiddenQuestion[], items: MealItem[]): MealItem[] {
  const out: MealItem[] = [];
  for (const q of questions) {
    const opt = q.options[q.selected];
    if (!opt || opt.grams === 0) continue;
    const parent = items.find((i) => i.key === q.forItem);
    if (!parent) continue;
    const fd = q.kind === 'sugar' ? FOOD_BY_ID.sugar : FOOD_BY_ID.olive_oil;
    const name = q.kind === 'dressing' ? 'Olive oil dressing' : fd.name;
    const it = itemFromFood(fd, opt.grams, opt.label, 'good', `for the ${parent.name.toLowerCase()}`);
    it.name = name;
    out.push(it);
  }
  return out;
}

export function itemNutrients(it: MealItem) {
  const k = it.grams / 100;
  return { kcal: it.per100.kcal * k, protein: it.per100.p * k, carbs: it.per100.c * k, fat: it.per100.f * k };
}

export function totals(items: MealItem[]) {
  return items.reduce(
    (acc, it) => {
      const n = itemNutrients(it);
      acc.kcal += n.kcal;
      acc.protein += n.protein;
      acc.carbs += n.carbs;
      acc.fat += n.fat;
      return acc;
    },
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

// Calorie-weighted error estimate, shown as the accuracy meter.
export function accuracy(items: MealItem[]): { pct: number; label: string; level: Confidence } {
  const base: Record<Confidence, number> = { high: 4, good: 9, rough: 18 };
  let sum = 0;
  let w = 0;
  for (const it of items) {
    const kcal = itemNutrients(it).kcal;
    const err = base[it.confidence] + (it.source === 'estimate' ? 5 : 0);
    sum += err * Math.max(kcal, 1);
    w += Math.max(kcal, 1);
  }
  const pct = w ? Math.round(sum / w) : 0;
  const level: Confidence = pct <= 7 ? 'high' : pct <= 13 ? 'good' : 'rough';
  const label = level === 'high' ? 'High' : level === 'good' ? 'Good' : 'Rough';
  return { pct, label, level };
}

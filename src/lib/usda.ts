// Online search of USDA FoodData Central (public domain, free).
// Get a free key at https://fdc.nal.usda.gov/api-key-signup and set EXPO_PUBLIC_USDA_API_KEY.
// DEMO_KEY works for testing but is heavily rate limited.
import { newKey, type MealItem } from './parser';

const KEY = process.env.EXPO_PUBLIC_USDA_API_KEY || 'DEMO_KEY';

export type UsdaFood = { fdcId: number; name: string; kcal: number; p: number; c: number; f: number };

type FdcNutrient = { nutrientNumber?: string; nutrientName?: string; unitName?: string; value?: number };
type FdcFood = { fdcId: number; description: string; foodNutrients?: FdcNutrient[] };

function pick(nutrients: FdcNutrient[], numbers: string[]) {
  for (const n of numbers) {
    const hit = nutrients.find((x) => x.nutrientNumber === n && typeof x.value === 'number');
    if (hit) return hit.value!;
  }
  return undefined;
}

function titleCase(s: string) {
  const lower = s.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export async function searchUsda(query: string): Promise<UsdaFood[]> {
  // Generic foods first (lab-measured and survey foods); branded products only if nothing matches.
  const generic = await searchDataTypes(query, 'Foundation,SR Legacy,Survey (FNDDS)');
  return generic.length ? generic : searchDataTypes(query, 'Branded');
}

// The API's proxy rejects raw parentheses (as in "Survey (FNDDS)"), so encode them too.
const enc = (s: string) => encodeURIComponent(s).replace(/\(/g, '%28').replace(/\)/g, '%29');

async function searchDataTypes(query: string, dataType: string): Promise<UsdaFood[]> {
  const url =
    `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${enc(KEY)}` +
    `&query=${enc(query)}&dataType=${dataType.split(',').map(enc).join(',')}&pageSize=8`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(res.status === 429 ? 'The food database is busy. Try again in a minute.' : `Search failed (${res.status}).`);
  const json = (await res.json()) as { foods?: FdcFood[] };
  return (json.foods ?? [])
    .map((fd) => {
      const ns = fd.foodNutrients ?? [];
      const p = pick(ns, ['203']) ?? 0;
      const c = pick(ns, ['205']) ?? 0;
      const f = pick(ns, ['204']) ?? 0;
      // Energy (208), or Atwater energy (957/958) for Foundation foods, or computed from macros.
      const kcal = pick(ns, ['208', '958', '957']) ?? p * 4 + c * 4 + f * 9;
      return { fdcId: fd.fdcId, name: titleCase(fd.description), kcal, p, c, f };
    })
    .filter((x) => x.kcal > 0 || x.p > 0);
}

export function itemFromUsda(fd: UsdaFood, grams = 100): MealItem {
  return {
    key: newKey(),
    name: fd.name,
    grams,
    per100: { kcal: fd.kcal, p: fd.p, c: fd.c, f: fd.f },
    source: 'usda',
    confidence: 'rough',
    amountLabel: `${grams} g`,
  };
}

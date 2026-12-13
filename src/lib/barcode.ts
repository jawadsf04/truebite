// Barcode lookup: the user's own saved products first, then Open Food Facts
// (free, open database of packaged food, https://world.openfoodfacts.org, data under ODbL).
import { Platform } from 'react-native';

import { newKey, type MealItem } from './parser';
import type { MyFood } from './store';

export type Product = Omit<MyFood, 'id' | 'lastUsed'> & { id?: string };

type OffNutriments = Record<string, number | string | undefined>;
type OffProduct = {
  product_name?: string;
  product_name_en?: string;
  generic_name?: string;
  brands?: string;
  nutriments?: OffNutriments;
  serving_quantity?: number | string;
  product_quantity?: number | string;
};

const num = (v: unknown) => {
  const n = typeof v === 'string' ? parseFloat(v) : typeof v === 'number' ? v : NaN;
  return Number.isFinite(n) ? n : undefined;
};

/** Only digits; 8 to 14 of them (EAN-8, UPC-A, EAN-13, GTIN-14). */
export function cleanBarcode(raw: string) {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 14 ? digits : null;
}

/**
 * Looks a barcode up in Open Food Facts.
 * Returns null when the product isn't there, or has no calorie values.
 */
export async function lookupOpenFoodFacts(barcode: string): Promise<Product | null> {
  const url =
    `https://world.openfoodfacts.org/api/v2/product/${barcode}` +
    '?fields=product_name,product_name_en,generic_name,brands,nutriments,serving_quantity,product_quantity';
  // Open Food Facts asks apps to identify themselves. Browsers don't allow setting User-Agent.
  const headers: Record<string, string> = Platform.OS === 'web' ? {} : { 'User-Agent': 'TrueBite/1.0 (mobile app)' };
  let res: Response;
  try {
    res = await fetch(url, { headers });
  } catch {
    throw new Error("Can't reach the food database. Check your connection.");
  }
  if (res.status === 404) return null;
  if (res.status === 429 || res.status === 503) throw new Error('The food database is busy. Try again in a minute.');
  if (!res.ok) throw new Error(`Lookup failed (${res.status}).`);
  const json = (await res.json()) as { status?: number; product?: OffProduct };
  if (json.status !== 1 || !json.product) return null;

  const p = json.product;
  const n = p.nutriments ?? {};
  const protein = num(n.proteins_100g) ?? 0;
  const carbs = num(n.carbohydrates_100g) ?? 0;
  const fat = num(n.fat_100g) ?? 0;
  // kcal, or converted from kJ, or computed from the macros.
  const kJ = num(n['energy-kj_100g']) ?? (n.energy_unit === 'kcal' ? undefined : num(n.energy_100g));
  const kcal = num(n['energy-kcal_100g']) ?? (kJ !== undefined ? kJ / 4.184 : undefined) ?? (protein || carbs || fat ? protein * 4 + carbs * 4 + fat * 9 : undefined);
  if (kcal === undefined) return null;

  const name = (p.product_name || p.product_name_en || p.generic_name || '').trim();
  const serving = num(p.serving_quantity);
  const pack = num(p.product_quantity);
  return {
    name: name || 'Unnamed product',
    brand: p.brands?.split(',')[0]?.trim() || undefined,
    barcode,
    per100: { kcal: round1(kcal), p: round1(protein), c: round1(carbs), f: round1(fat) },
    servingG: serving && serving > 0 && serving < 2000 ? Math.round(serving) : undefined,
    packG: pack && pack > 0 && pack < 5000 ? Math.round(pack) : undefined,
    from: 'database',
  };
}

const round1 = (v: number) => Math.round(v * 10) / 10;

export function itemFromProduct(f: Product, grams: number): MealItem {
  return {
    key: newKey(),
    name: f.brand && !f.name.toLowerCase().includes(f.brand.toLowerCase()) ? `${f.name} (${f.brand})` : f.name,
    grams: Math.round(grams),
    per100: { ...f.per100 },
    source: 'custom',
    confidence: 'high', // label values and a weighed amount
    amountLabel: `${Math.round(grams)} g`,
  };
}

/** Protein per 100 kcal: how "protein-dense" a food is. */
export function proteinQuality(per100: { kcal: number; p: number }) {
  if (per100.kcal <= 0) return null;
  const density = (per100.p / per100.kcal) * 100; // g protein per 100 kcal
  const value = Math.round(density * 10) / 10;
  if (density >= 10) return { value, label: 'Protein star', tone: 'great' as const };
  if (density >= 5) return { value, label: 'Good protein', tone: 'good' as const };
  if (density >= 2) return { value, label: 'Some protein', tone: 'ok' as const };
  return { value, label: 'Low protein', tone: 'low' as const };
}

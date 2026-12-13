// Protein gap coach: suggests small, protein-rich additions that fit the calories left today.
import { FOOD_BY_ID } from './foods';
import { itemFromFood, totals, type MealItem } from './parser';
import type { Meal } from './store';

type Combo = { label: string; parts: [foodId: string, grams: number, amount: string][] };

const COMBOS: Combo[] = [
  { label: 'Greek yogurt with almonds', parts: [['greek_yogurt', 170, '1 serving'], ['almonds', 14, '½ handful']] },
  { label: 'Tuna on rice cakes', parts: [['tuna', 120, '1 can']] },
  { label: 'Protein shake', parts: [['whey', 30, '1 scoop'], ['almond_milk', 250, '1 glass']] },
  { label: 'Cottage cheese with berries', parts: [['cottage', 113, '1 serving'], ['blueberries', 74, '½ cup']] },
  { label: 'Grilled chicken breast', parts: [['chicken_breast', 120, '1 serving']] },
  { label: '3 egg whites and 1 egg', parts: [['egg_white', 99, '3 pieces'], ['egg', 50, '1 piece']] },
  { label: 'Turkey slices roll-ups', parts: [['turkey_slices', 112, '4 slices']] },
  { label: 'Lentil soup', parts: [['lentils', 198, '1 cup']] },
  { label: 'Shrimp', parts: [['shrimp', 150, '150 g']] },
  { label: 'Hummus with veggies', parts: [['hummus', 60, '1 serving'], ['carrot', 61, '1 piece'], ['cucumber', 100, '½ piece']] },
  { label: 'Labneh with cucumber', parts: [['labneh', 60, '3 tbsp'], ['cucumber', 100, '½ piece']] },
];

export type Suggestion = { label: string; kcal: number; protein: number; items: MealItem[]; familiar: boolean };

export function proteinSuggestions(proteinLeft: number, kcalLeft: number, history: Meal[], max = 2): Suggestion[] {
  if (proteinLeft < 8) return [];
  const eatenIds = new Set(history.flatMap((m) => m.items.map((i) => i.name)));
  const options = COMBOS.map((c) => {
    const items = c.parts.map(([id, g, amount]) => itemFromFood(FOOD_BY_ID[id], g, amount, 'good'));
    const t = totals(items);
    const familiar = c.parts.some(([id]) => eatenIds.has(FOOD_BY_ID[id].name));
    return { label: c.label, kcal: Math.round(t.kcal), protein: Math.round(t.protein), items, familiar };
  }).filter((o) => o.kcal <= Math.max(kcalLeft, 0) + 60);

  // Prefer foods the user already eats, then the best protein per calorie.
  options.sort((a, b) => Number(b.familiar) - Number(a.familiar) || b.protein / b.kcal - a.protein / a.kcal);
  return options.slice(0, max);
}

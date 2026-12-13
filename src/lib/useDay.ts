import { useMemo } from 'react';

import { dateKey, targets } from './health';
import { totals } from './parser';
import { latestWeight, useStore, type Meal } from './store';

export function mealTotals(meals: Meal[]) {
  return totals(meals.flatMap((m) => m.items));
}

/** Everything the Today screen needs for one day. */
export function useDay(date = dateKey()) {
  const profile = useStore((s) => s.profile);
  const weights = useStore((s) => s.weights);
  const allMeals = useStore((s) => s.meals);
  const weight = latestWeight({ weights, profile });

  return useMemo(() => {
    const meals = allMeals.filter((m) => m.date === date);
    const eaten = mealTotals(meals);
    const goal = profile ? targets(profile, weight) : undefined;
    return { meals, eaten, goal, weight };
  }, [allMeals, date, profile, weight]);
}

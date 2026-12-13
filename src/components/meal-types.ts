import type { IconName } from '@/components/ui';
import type { MealType } from '@/lib/store';
import { C } from '@/lib/theme';

export const MEALS: { type: MealType; label: string; icon: IconName; color: string; bg: string }[] = [
  { type: 'breakfast', label: 'Breakfast', icon: 'cafe', color: C.peachDark, bg: C.peachSoft },
  { type: 'lunch', label: 'Lunch', icon: 'restaurant', color: C.mintDark, bg: C.mintSoft },
  { type: 'dinner', label: 'Dinner', icon: 'moon', color: C.lavenderDark, bg: C.lavenderSoft },
  { type: 'snack', label: 'Snacks', icon: 'nutrition', color: C.roseDark, bg: C.roseSoft },
];

export function mealForNow(): MealType {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

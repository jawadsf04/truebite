import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { dateKey, type Profile } from './health';
import type { MealItem } from './parser';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type Meal = {
  id: string;
  date: string;
  type: MealType;
  items: MealItem[];
  text: string;
  createdAt: number;
};

export type Supplement = {
  id: string;
  name: string;
  dose: string;
  hour: number;
  minute: number;
  color: string;
  remind: boolean;
  notificationId?: string; // device-specific
};

export type Reminder = {
  enabled: boolean;
  hour: number;
  minute: number;
  days: number[]; // 1 = Sunday ... 7 = Saturday (expo-notifications weekday)
  notificationIds: string[]; // device-specific
};

export type ReminderKey = 'gym' | 'walk' | 'weighIn';

/** A product the user scanned or typed in from a nutrition label. Values are per 100 g. */
export type MyFood = {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  per100: { kcal: number; p: number; c: number; f: number };
  servingG?: number;
  packG?: number;
  from: 'database' | 'label'; // Open Food Facts, or typed by the user
  lastUsed: number;
};

/** Everything that belongs to the user and is synced to their account. */
export type UserData = {
  profile?: Profile;
  meals: Meal[];
  weights: { date: string; kg: number }[];
  water: Record<string, number>;
  steps: Record<string, number>;
  workouts: Record<string, string>; // date -> workout type
  supplements: Supplement[];
  supplementLog: Record<string, string[]>; // date -> supplement ids taken
  reminders: Record<ReminderKey, Reminder>;
  myFoods: MyFood[];
};

type State = UserData & {
  hydrated: boolean;
  ownerId?: string; // account the local data belongs to
  updatedAt: number; // last local change, for sync

  setProfile: (p: Profile) => void;
  addMeal: (m: Omit<Meal, 'id' | 'createdAt'>) => void;
  removeMeal: (id: string) => void;
  logWeight: (kg: number, date?: string) => void;
  addWater: (delta: number, date?: string) => void;
  setSteps: (n: number, date?: string) => void;
  toggleWorkout: (type: string, date?: string) => void;
  upsertSupplement: (s: Supplement) => void;
  removeSupplement: (id: string) => void;
  toggleSupplementTaken: (id: string, date?: string) => void;
  setReminder: (k: ReminderKey, r: Reminder) => void;
  /** Save a scanned or typed-in product (matched by barcode, else by id) and mark it as just used. */
  saveMyFood: (f: Omit<MyFood, 'id' | 'lastUsed'> & { id?: string }) => MyFood;
  removeMyFood: (id: string) => void;
  /** Replace all user data, e.g. with what's stored in the account. */
  replaceData: (d: UserData, ownerId: string, updatedAt: number) => void;
  setOwner: (id: string | undefined) => void;
  resetAll: () => void;
};

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const defaultReminders: Record<ReminderKey, Reminder> = {
  gym: { enabled: false, hour: 18, minute: 0, days: [2, 4, 6], notificationIds: [] },
  walk: { enabled: false, hour: 17, minute: 30, days: [1, 2, 3, 4, 5, 6, 7], notificationIds: [] },
  weighIn: { enabled: false, hour: 7, minute: 30, days: [1, 2, 3, 4, 5, 6, 7], notificationIds: [] },
};

export const emptyData = (): UserData => ({
  profile: undefined,
  meals: [],
  weights: [],
  water: {},
  steps: {},
  workouts: {},
  supplements: [],
  supplementLog: {},
  reminders: defaultReminders,
  myFoods: [],
});

export function pickData(s: UserData): UserData {
  const { profile, meals, weights, water, steps, workouts, supplements, supplementLog, reminders, myFoods } = s;
  return { profile, meals, weights, water, steps, workouts, supplements, supplementLog, reminders, myFoods };
}

export const hasAnyData = (d: UserData) => !!d.profile || d.meals.length > 0 || d.weights.length > 0;

const now = () => Date.now();

export const useStore = create<State>()(
  persist(
    (set) => ({
      hydrated: false,
      ownerId: undefined,
      updatedAt: 0,
      ...emptyData(),

      setProfile: (p) =>
        set((s) => {
          // First save also records the starting weight.
          const weights = s.weights.length ? s.weights : [{ date: dateKey(), kg: p.startWeightKg }];
          return { profile: p, weights, updatedAt: now() };
        }),

      addMeal: (m) => set((s) => ({ meals: [...s.meals, { ...m, id: uid(), createdAt: now() }], updatedAt: now() })),
      removeMeal: (id) => set((s) => ({ meals: s.meals.filter((m) => m.id !== id), updatedAt: now() })),

      logWeight: (kg, date = dateKey()) =>
        set((s) => {
          const others = s.weights.filter((w) => w.date !== date);
          const weights = [...others, { date, kg }].sort((a, b) => a.date.localeCompare(b.date));
          return { weights, updatedAt: now() };
        }),

      addWater: (delta, date = dateKey()) =>
        set((s) => ({ water: { ...s.water, [date]: Math.max(0, (s.water[date] ?? 0) + delta) }, updatedAt: now() })),

      setSteps: (n, date = dateKey()) =>
        set((s) => {
          const v = Math.max(0, Math.round(n));
          return s.steps[date] === v ? {} : { steps: { ...s.steps, [date]: v }, updatedAt: now() };
        }),

      toggleWorkout: (type, date = dateKey()) =>
        set((s) => {
          const w = { ...s.workouts };
          if (w[date] === type) delete w[date];
          else w[date] = type;
          return { workouts: w, updatedAt: now() };
        }),

      upsertSupplement: (sup) =>
        set((s) => {
          const exists = s.supplements.some((x) => x.id === sup.id);
          return {
            supplements: exists ? s.supplements.map((x) => (x.id === sup.id ? sup : x)) : [...s.supplements, sup],
            updatedAt: now(),
          };
        }),
      removeSupplement: (id) => set((s) => ({ supplements: s.supplements.filter((x) => x.id !== id), updatedAt: now() })),
      toggleSupplementTaken: (id, date = dateKey()) =>
        set((s) => {
          const taken = s.supplementLog[date] ?? [];
          const next = taken.includes(id) ? taken.filter((x) => x !== id) : [...taken, id];
          return { supplementLog: { ...s.supplementLog, [date]: next }, updatedAt: now() };
        }),

      setReminder: (k, r) => set((s) => ({ reminders: { ...s.reminders, [k]: r }, updatedAt: now() })),

      saveMyFood: (f) => {
        const s = useStore.getState();
        const existing = s.myFoods.find((x) => (f.id && x.id === f.id) || (f.barcode && x.barcode === f.barcode));
        const saved: MyFood = { ...f, id: existing?.id ?? uid(), lastUsed: now() };
        set({ myFoods: [saved, ...s.myFoods.filter((x) => x.id !== saved.id)], updatedAt: now() });
        return saved;
      },
      removeMyFood: (id) => set((s) => ({ myFoods: s.myFoods.filter((x) => x.id !== id), updatedAt: now() })),

      replaceData: (d, ownerId, updatedAt) => set({ ...emptyData(), ...d, ownerId, updatedAt }),
      setOwner: (id) => set({ ownerId: id }),
      resetAll: () => set({ ...emptyData(), ownerId: undefined, updatedAt: 0 }),
    }),
    {
      name: 'truebite-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hydrated: _h, ...rest }) => rest,
      onRehydrateStorage: () => () => {
        useStore.setState({ hydrated: true });
      },
    },
  ),
);

export const newId = uid;

// ----- Selectors -----
export function latestWeight(s: Pick<State, 'weights' | 'profile'>) {
  return s.weights.length ? s.weights[s.weights.length - 1].kg : (s.profile?.startWeightKg ?? 0);
}

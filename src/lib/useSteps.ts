// Live step count from the phone's motion sensor.
// iOS: reads today's total from Core Motion. Android: counts while the app is open (needs a development build).
// Web or no sensor: returns available = false and the user can enter steps by hand.
import { Pedometer } from 'expo-sensors';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { dateKey } from './health';
import { useStore } from './store';

export function useSteps() {
  const [available, setAvailable] = useState<boolean | null>(Platform.OS === 'web' ? false : null);
  const setSteps = useStore((s) => s.setSteps);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    let sub: { remove: () => void } | undefined;
    let cancelled = false;
    (async () => {
      try {
        const ok = await Pedometer.isAvailableAsync();
        const perm = ok ? await Pedometer.requestPermissionsAsync() : { granted: false };
        if (cancelled) return;
        setAvailable(ok && perm.granted);
        if (!ok || !perm.granted) return;

        let base = useStore.getState().steps[dateKey()] ?? 0;
        if (Platform.OS === 'ios') {
          const start = new Date();
          start.setHours(0, 0, 0, 0);
          const { steps } = await Pedometer.getStepCountAsync(start, new Date());
          base = steps;
          setSteps(steps);
        }
        sub = Pedometer.watchStepCount((r) => setSteps(base + r.steps));
      } catch {
        if (!cancelled) setAvailable(false);
      }
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [setSteps]);

  return { available };
}

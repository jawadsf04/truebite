import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { startAuth, useAuth } from '@/lib/auth';
import { useStore } from '@/lib/store';
import { C } from '@/lib/theme';

export default function RootLayout() {
  const hydrated = useStore((s) => s.hydrated);
  const hasProfile = useStore((s) => !!s.profile);
  const ready = useAuth((s) => s.ready);
  const signedIn = useAuth((s) => !!s.session);
  const userId = useAuth((s) => s.session?.user.id);
  const ownerId = useStore((s) => s.ownerId);
  // Wait for the account's data only when this phone doesn't already have it.
  const syncing = useAuth((s) => s.syncing) && ownerId !== userId;

  useEffect(() => {
    startAuth();
  }, []);

  if (!hydrated || !ready || syncing) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <ActivityIndicator color={C.rose} />
        {syncing ? <Text style={{ color: C.textSoft }}>Loading your data…</Text> : null}
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Protected guard={signedIn && hasProfile} redirectTo={signedIn ? '/onboarding' : '/sign-in'}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn} redirectTo="/sign-in">
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn} redirectTo={hasProfile ? '/' : '/onboarding'}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}

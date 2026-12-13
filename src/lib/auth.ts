// Account state and cloud sync.
// Local data (AsyncStorage) stays the source of truth while using the app; each change is pushed to the
// user's row in Supabase a moment later. On sign-in, the newer of local and cloud data wins.
import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { cancelAllOnDevice, rescheduleAll } from './notify';
import { emptyData, hasAnyData, pickData, useStore, type UserData } from './store';
import { supabase, supabaseConfigured } from './supabase';

type AuthState = {
  ready: boolean; // initial session check finished
  session: Session | null;
  syncing: boolean; // loading account data after sign-in
  lastSyncedAt?: number;
  syncError?: string;
};

export const useAuth = create<AuthState>()(() => ({ ready: false, session: null, syncing: false }));

const TABLE = 'user_data';
let unsubscribeStore: (() => void) | undefined;
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let started = false;

/** Call once at startup. */
export function startAuth() {
  if (started) return;
  started = true;
  if (!supabaseConfigured) {
    useAuth.setState({ ready: true });
    return;
  }
  supabase.auth.onAuthStateChange((event, session) => {
    const prev = useAuth.getState().session;
    useAuth.setState({ session, ready: true });
    const userId = session?.user.id;
    if (!userId) {
      stopSync();
      return;
    }
    // Load account data on sign-in and on app start, but not on every token refresh.
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
      if (prev?.user.id !== userId || event === 'INITIAL_SESSION') {
        // Supabase recommends not awaiting other Supabase calls inside this callback.
        setTimeout(() => void loadAccountData(userId), 0);
      }
    }
  });
}

async function waitForHydration() {
  if (useStore.getState().hydrated) return;
  await new Promise<void>((resolve) => {
    const unsub = useStore.subscribe((s) => {
      if (s.hydrated) {
        unsub();
        resolve();
      }
    });
  });
}

export async function loadAccountData(userId: string) {
  useAuth.setState({ syncing: true, syncError: undefined });
  try {
    await waitForHydration();
    const { data: row, error } = await supabase.from(TABLE).select('data, updated_at').eq('user_id', userId).maybeSingle();
    if (error) throw error;

    const local = useStore.getState();
    const localIsMine = local.ownerId === userId || (local.ownerId === undefined && hasAnyData(local));

    if (row) {
      const remoteAt = new Date(row.updated_at as string).getTime();
      if (localIsMine && local.ownerId === userId && local.updatedAt > remoteAt) {
        await pushNow(userId); // offline edits on this phone are newer
      } else {
        useStore.getState().replaceData({ ...emptyData(), ...(row.data as UserData) }, userId, remoteAt);
        await rescheduleAll();
      }
    } else if (localIsMine) {
      // New account: keep what was tracked on this phone before signing up.
      useStore.getState().setOwner(userId);
      await pushNow(userId);
    } else {
      // Another account's data was on this phone: start clean.
      await cancelAllOnDevice();
      useStore.getState().resetAll();
      useStore.getState().setOwner(userId);
    }
    startSync(userId);
    useAuth.setState({ syncing: false, lastSyncedAt: Date.now() });
  } catch (e) {
    // Offline or server error: keep using local data, retry pushes later.
    if (!useStore.getState().ownerId) useStore.getState().setOwner(userId);
    startSync(userId);
    useAuth.setState({ syncing: false, syncError: messageOf(e) });
  }
}

function startSync(userId: string) {
  stopSync();
  unsubscribeStore = useStore.subscribe((s, prev) => {
    if (s.updatedAt !== prev.updatedAt && s.ownerId === userId) schedulePush(userId);
  });
}

function stopSync() {
  unsubscribeStore?.();
  unsubscribeStore = undefined;
  if (pushTimer) clearTimeout(pushTimer);
}

function schedulePush(userId: string) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void pushNow(userId), 1500);
}

export async function pushNow(userId: string) {
  const s = useStore.getState();
  const { error } = await supabase.from(TABLE).upsert({
    user_id: userId,
    data: pickData(s),
    updated_at: new Date(s.updatedAt || Date.now()).toISOString(),
  });
  if (error) {
    useAuth.setState({ syncError: messageOf(error) });
    // Try again a bit later (for example after coming back online).
    pushTimer = setTimeout(() => void pushNow(userId), 30000);
  } else {
    useAuth.setState({ lastSyncedAt: Date.now(), syncError: undefined });
  }
}

// ----- Account actions used by the screens -----

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(friendly(error.message));
}

/** Returns true if the user must confirm their email before signing in. */
export async function signUp(email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(friendly(error.message));
  return !data.session;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
  if (error) throw new Error(friendly(error.message));
}

export async function signOut() {
  const userId = useAuth.getState().session?.user.id;
  if (userId) await pushNow(userId).catch(() => undefined); // save latest changes first
  stopSync();
  await cancelAllOnDevice();
  const { error } = await supabase.auth.signOut();
  if (error) await supabase.auth.signOut({ scope: 'local' }); // offline: sign out on this phone anyway
  useStore.getState().resetAll();
}

export async function deleteAccount() {
  const { error } = await supabase.rpc('delete_own_account');
  if (error) throw new Error(friendly(error.message));
  stopSync();
  await cancelAllOnDevice();
  await supabase.auth.signOut({ scope: 'local' });
  useStore.getState().resetAll();
}

function messageOf(e: unknown) {
  return e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Sync failed';
}

function friendly(msg: string) {
  if (/invalid login credentials/i.test(msg)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(msg)) return 'Confirm your email first. Check your inbox for the link.';
  if (/already registered/i.test(msg)) return 'An account with this email already exists. Sign in instead.';
  if (/password should be at least/i.test(msg)) return 'Use a password with at least 6 characters.';
  if (/email address .* is invalid/i.test(msg)) return "That email address can't receive mail. Check it and try again.";
  if (/rate limit/i.test(msg)) return 'Too many tries. Wait a minute and try again.';
  if (/network|fetch/i.test(msg)) return "Can't reach the server. Check your connection.";
  return msg;
}

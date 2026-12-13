import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, H1, Row, Screen, T } from '@/components/ui';
import { sendPasswordReset, signIn, signUp } from '@/lib/auth';
import { supabaseConfigured } from '@/lib/supabase';
import { C, R, S } from '@/lib/theme';

type Mode = 'signin' | 'signup' | 'reset';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignIn() {
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function switchMode(m: Mode) {
    setMode(m);
    setError('');
    setNotice('');
  }

  async function submit() {
    setError('');
    setNotice('');
    if (!EMAIL_RE.test(email.trim())) return setError('Enter a valid email address.');
    if (mode !== 'reset' && password.length < 6) return setError('Use a password with at least 6 characters.');
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else if (mode === 'signup') {
        const needsConfirm = await signUp(email, password);
        if (needsConfirm) {
          setMode('signin');
          setNotice(`We sent a confirmation link to ${email.trim()}. Open it, then sign in here.`);
        }
      } else {
        await sendPasswordReset(email);
        setMode('signin');
        setNotice(`If an account exists for ${email.trim()}, a reset link is on its way.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'signup' ? 'Create your account' : mode === 'signin' ? 'Welcome back' : 'Reset your password';
  const cta = mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link';

  return (
    <Screen>
      <View style={{ gap: S.lg, marginTop: S.xl }}>
        <View style={styles.logo}>
          <Ionicons name="leaf" size={38} color={C.white} />
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <H1 style={{ textAlign: 'center' }}>TrueBite</H1>
          <T soft style={{ textAlign: 'center' }}>
            The honest food tracker. Your data is saved to your account, so it&apos;s safe if you change phones.
          </T>
        </View>

        {!supabaseConfigured ? (
          <Card tint={C.peachSoft}>
            <Text style={{ color: C.peachDark, fontWeight: '700' }}>Accounts aren&apos;t connected yet</Text>
            <Text style={{ color: C.peachDark, fontSize: 13 }}>
              Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to truebite/.env, then restart the app.
              See the README for setup steps.
            </Text>
          </Card>
        ) : null}

        <Card>
          <Text style={{ fontSize: 20, fontWeight: '700', color: C.text }}>{title}</Text>
          {notice ? (
            <View style={[styles.banner, { backgroundColor: C.mintSoft }]}>
              <Ionicons name="mail" size={18} color={C.mintDark} />
              <Text style={{ color: C.mintDark, fontSize: 13, flex: 1 }}>{notice}</Text>
            </View>
          ) : null}

          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                setError('');
              }}
              placeholder="sara@example.com"
              placeholderTextColor={C.textMuted}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              style={styles.input}
            />
          </View>

          {mode !== 'reset' ? (
            <View style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={styles.label}>Password</Text>
                {mode === 'signin' ? (
                  <Pressable onPress={() => switchMode('reset')} hitSlop={8}>
                    <Text style={{ color: C.rose, fontSize: 13, fontWeight: '600' }}>Forgot password?</Text>
                  </Pressable>
                ) : null}
              </Row>
              <View style={[styles.input, styles.pwWrap]}>
                <TextInput
                  value={password}
                  onChangeText={(t) => {
                    setPassword(t);
                    setError('');
                  }}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                  placeholderTextColor={C.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  textContentType={mode === 'signup' ? 'newPassword' : 'password'}
                  style={{ flex: 1, fontSize: 16, color: C.text, paddingVertical: 12 }}
                  onSubmitEditing={submit}
                />
                <Pressable
                  onPress={() => setShowPassword((v) => !v)}
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  hitSlop={8}>
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={C.textSoft} />
                </Pressable>
              </View>
            </View>
          ) : null}

          {error ? <Text style={{ color: C.danger, fontSize: 13 }}>{error}</Text> : null}

          <Button label={busy ? 'Please wait…' : cta} onPress={submit} disabled={busy || !supabaseConfigured} />

          <Row style={{ justifyContent: 'center' }} gap={6}>
            {mode === 'signup' ? (
              <>
                <T soft small>
                  Already have an account?
                </T>
                <Pressable onPress={() => switchMode('signin')} hitSlop={8}>
                  <Text style={styles.link}>Sign in</Text>
                </Pressable>
              </>
            ) : mode === 'signin' ? (
              <>
                <T soft small>
                  New to TrueBite?
                </T>
                <Pressable onPress={() => switchMode('signup')} hitSlop={8}>
                  <Text style={styles.link}>Create an account</Text>
                </Pressable>
              </>
            ) : (
              <Pressable onPress={() => switchMode('signin')} hitSlop={8}>
                <Text style={styles.link}>Back to sign in</Text>
              </Pressable>
            )}
          </Row>
        </Card>

        <Row style={{ alignItems: 'flex-start', paddingHorizontal: S.sm }}>
          <Ionicons name="lock-closed" size={14} color={C.textSoft} style={{ marginTop: 2 }} />
          <T soft small style={{ flex: 1 }}>
            Only you can see your data. No ads, and nothing is sold.
          </T>
        </Row>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { width: 76, height: 76, borderRadius: 26, backgroundColor: C.rose, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, color: C.textSoft, fontWeight: '500' },
  input: { backgroundColor: C.card, borderRadius: R.md, borderWidth: 1, borderColor: C.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: C.text },
  pwWrap: { flexDirection: 'row', alignItems: 'center', paddingVertical: 0, gap: 8 },
  banner: { flexDirection: 'row', gap: 8, alignItems: 'center', padding: S.md, borderRadius: R.md },
  link: { color: C.rose, fontSize: 13, fontWeight: '700' },
});

import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { TextInput } from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/application/auth/authStore';
import { useLoginMutation } from '@/application/auth/useAuth';
import { Button, Card, Notice, Text, TextField, colors, space } from '@/ui';
import { AuthLink, AuthShell } from './AuthShell';
import { PasswordField } from './PasswordField';

const IDLE_NOTICE = 'Sesi berakhir karena tidak aktif. Silakan masuk lagi.';
const EXPIRED_NOTICE = 'Sesi berakhir. Silakan masuk lagi.';

function lockoutText(seconds: number): string {
  return `Terlalu banyak percobaan. Coba lagi dalam ${seconds} detik.`;
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Nomor WA atau kata sandi salah.';
}

function retryAfterSeconds(error: unknown): number {
  if (typeof error !== 'object' || error === null) return 0;
  const value = (error as { retryAfterSec?: unknown }).retryAfterSec;
  return typeof value === 'number' && value > 0 ? Math.ceil(value) : 0;
}

/** Signed-out entry. A successful login flips the root `Stack.Protected` guard — no manual navigation. */
export default function LoginScreen() {
  const loginMutation = useLoginMutation();
  const logoutReason = useAuthStore((state) => state.logoutReason);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [lockSec, setLockSec] = useState(0);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (lockSec <= 0) return;
    const t = setInterval(() => setLockSec((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, [lockSec > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const locked = lockSec > 0;
  const busy = loginMutation.isPending;
  const canSubmit = phone.trim().length > 0 && password.length > 0 && !locked && !busy;

  async function submit() {
    if (!canSubmit) return;
    setError('');
    try {
      await loginMutation.mutateAsync({ phone: phone.trim(), password });
      setPassword('');
    } catch (err) {
      const retryAfter = retryAfterSeconds(err);
      if (retryAfter > 0) {
        setLockSec(retryAfter);
      } else {
        setError(errorMessage(err));
      }
    }
  }

  return (
    <AuthShell>
      <Card style={{ gap: space.md }}>
        <TextField
          label="Nomor WA"
          value={phone}
          onChangeText={(v) => { setPhone(v); setError(''); }}
          placeholder="0812-3456-7890"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <PasswordField
          ref={passwordRef}
          label="Kata sandi"
          value={password}
          onChangeText={(v) => { setPassword(v); setError(''); }}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
        />
        {locked ? <Notice kind="error" text={lockoutText(lockSec)} /> : error ? <Notice kind="error" text={error} /> : null}
        {!locked && !error && logoutReason === 'idle' ? <Text variant="footnote" color={colors.textSecondary}>{IDLE_NOTICE}</Text> : null}
        {!locked && !error && logoutReason === 'expired' ? <Text variant="footnote" color={colors.textSecondary}>{EXPIRED_NOTICE}</Text> : null}
        <Button label="Masuk" onPress={() => void submit()} disabled={!canSubmit} loading={busy} block />
        <AuthLink prefix="Baru pertama kali di sini?" label="Daftar akun" onPress={() => router.push('/register')} />
      </Card>
    </AuthShell>
  );
}

import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { View, TextInput } from 'react-native';
import { router } from 'expo-router';
import { demoUsers, journeyStages, roleLabels } from '@/domain/data/seed';
import { lockoutRemainingSec, useApp } from '@/store';
import { Button, Card, List, ListRow, Notice, Text, TextField, colors, space } from '@/ui';
import { AuthLink, AuthShell } from './AuthShell';
import { PasswordField } from './PasswordField';

const IDLE_NOTICE = 'Sesi berakhir karena tidak aktif. Silakan masuk lagi.';

function lockoutText(seconds: number): string {
  return `Terlalu banyak percobaan. Coba lagi dalam ${seconds} detik.`;
}

/** Signed-out entry. A successful login flips the root `Stack.Protected` guard — no manual navigation. */
export default function LoginScreen() {
  const { login, loginDemo, logoutReason } = useApp();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // Seconds left on a login lockout (persisted by the store, so it survives an app restart).
  const [lockSec, setLockSec] = useState(0);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    let alive = true;
    void lockoutRemainingSec().then((sec) => { if (alive) setLockSec(sec); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (lockSec <= 0) return;
    const t = setInterval(() => setLockSec((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(t);
  }, [lockSec > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const locked = lockSec > 0;
  const canSubmit = phone.trim().length > 0 && password.length > 0 && !locked && !busy;

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    try {
      const result = await login(phone, password);
      if (result.ok) {
        setPassword('');
      } else {
        setError(result.error);
        if (result.retryAfterSec) setLockSec(result.retryAfterSec);
      }
    } finally {
      setBusy(false);
    }
  }

  async function loginAsDemo(userId: string) {
    if (!loginDemo || busy) return;
    setBusy(true);
    try {
      if (!(await loginDemo(userId))) setError('Akun demo tidak tersedia.');
    } finally {
      setBusy(false);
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
        <Button label="Masuk" onPress={() => void submit()} disabled={!canSubmit} block />
        <AuthLink prefix="Baru pertama kali di sini?" label="Daftar akun" onPress={() => router.push('/register')} />
      </Card>

      {loginDemo ? (
      <View style={{ gap: space.sm }}>
        <Text variant="footnote" color={colors.textTertiary} align="center">Mode demo — coba tampilan sesuai peran</Text>
        <Card style={{ paddingVertical: space.xs }}>
          <List>
            {demoUsers.map((u) => {
              const stage = journeyStages.find((s) => s.id === u.journeyStageId)?.label;
              return (
                <ListRow
                  key={u.id}
                  title={u.name}
                  subtitle={stage ? `${roleLabels[u.role]} · ${stage}` : roleLabels[u.role]}
                  onPress={() => void loginAsDemo(u.id)}
                  accessibilityHint="Masuk dengan akun demo ini"
                />
              );
            })}
          </List>
        </Card>
      </View>
      ) : null}
    </AuthShell>
  );
}

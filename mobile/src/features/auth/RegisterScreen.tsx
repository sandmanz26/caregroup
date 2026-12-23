import { useRef, useState, type ComponentRef } from 'react';
import { View, TextInput } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { useRegisterMutation } from '@/application/auth/useAuth';
import { phoneError } from '@/domain/validation';
import { Button, Card, IconTile, Notice, Text, TextField, colors, space } from '@/ui';
import { AuthLink, AuthShell } from './AuthShell';

function goToLogin() {
  if (router.canGoBack()) router.back();
  else router.replace('/login');
}

function SuccessCard() {
  return (
    <Card style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl }}>
      <IconTile icon={CheckCircle2} tone="green" size={52} round />
      <Text variant="headline" accessibilityRole="header">Pendaftaran terkirim</Text>
      <Text variant="callout" color={colors.textSecondary} align="center">
        Admin akan meninjau dan menempatkanmu di salah satu Care Group. Kamu akan dihubungi lewat Nomor WA yang kamu daftarkan begitu akun dan kata sandimu siap.
      </Text>
      <AuthLink label="Kembali ke halaman masuk" onPress={goToLogin} />
    </Card>
  );
}

export default function RegisterScreen() {
  const registerMutation = useRegisterMutation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);

  const busy = registerMutation.isPending;
  const canSubmit = name.trim().length > 0 && phone.trim().length > 0 && !busy;
  const phoneProblem = phoneTouched ? phoneError(phone) : null;

  async function submit() {
    if (!canSubmit) return;
    setError('');
    setPhoneTouched(true);
    if (phoneError(phone)) return;
    try {
      await registerMutation.mutateAsync({ name: name.trim(), phone: phone.trim() });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Pendaftaran gagal. Coba lagi.');
    }
  }

  return (
    <AuthShell logoSize={80} hasNavHeader>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        <Text variant="title" align="center" accessibilityRole="header">Daftar Akun Baru</Text>
        <Text variant="callout" color={colors.textSecondary} align="center">Isi data singkat ini untuk mulai bergabung di GKI Gejayan.</Text>
      </View>
      {submitted ? (
        <SuccessCard />
      ) : (
        <Card style={{ gap: space.md }}>
          <TextField
            label="Nama Lengkap"
            value={name}
            onChangeText={(v) => { setName(v); setError(''); }}
            placeholder="Nama sesuai KTP"
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
          />
          <TextField
            ref={phoneRef}
            label="Nomor WA"
            hint="Admin akan menghubungi nomor ini untuk mengaktifkan akunmu."
            value={phone}
            onChangeText={(v) => { setPhone(v); setError(''); }}
            onBlur={() => setPhoneTouched(phone.trim().length > 0)}
            error={phoneProblem}
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
            placeholder="0812-3456-7890"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            autoCorrect={false}
          />
          {error ? <Notice kind="error" text={error} /> : null}
          <Button label="Daftar" onPress={() => void submit()} disabled={!canSubmit} loading={busy} block />
          <AuthLink prefix="Sudah punya akun?" label="Masuk" onPress={goToLogin} />
        </Card>
      )}
    </AuthShell>
  );
}

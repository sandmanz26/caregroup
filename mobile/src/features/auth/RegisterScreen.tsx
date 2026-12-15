import { useRef, useState, type ComponentRef } from 'react';
import { View, TextInput } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { phoneError } from '@/domain/validation';
import { useApp } from '@/store';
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
  const { registerUser } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);

  const canSubmit = name.trim().length > 0 && phone.trim().length > 0;
  const phoneProblem = phoneTouched ? phoneError(phone) : null;

  function submit() {
    if (!canSubmit) return;
    setError('');
    setPhoneTouched(true);
    if (phoneError(phone)) return;
    const result = registerUser({ name: name.trim(), phone: phone.trim() });
    if (result.ok) setSubmitted(true);
    else setError(result.error);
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
            onSubmitEditing={submit}
            placeholder="0812-3456-7890"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            autoCorrect={false}
          />
          {error ? <Notice kind="error" text={error} /> : null}
          <Button label="Daftar" onPress={submit} disabled={!canSubmit} block />
          <AuthLink prefix="Sudah punya akun?" label="Masuk" onPress={goToLogin} />
        </Card>
      )}
    </AuthShell>
  );
}

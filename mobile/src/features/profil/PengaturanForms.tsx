import { useState } from 'react';
import { PasswordField } from '@/features/auth/PasswordField';
import { useChangePasswordMutation, useUpdateProfileMutation } from '@/application/auth/useAuth';
import type { AuthenticatedUser } from '@/domain/entities/auth';
import { fieldError, validateBirthDate } from '@/domain/validation';
import { Button, Card, Notice, Section, TextField, space } from '@/ui';

type Message = { kind: 'success' | 'error'; text: string } | null;

const PASSWORD_MISMATCH = 'Kata sandi baru dan ulangannya tidak sama.';

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

export function ProfileForm({ user }: { user: AuthenticatedUser }) {
  const updateProfileMutation = useUpdateProfileMutation();
  const hasMemberProfile = Boolean(user.memberId);
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState(user.address ?? '');
  const [university, setUniversity] = useState(user.university ?? '');
  const [birthDate, setBirthDate] = useState(user.birthDate ?? '');
  const [message, setMessage] = useState<Message>(null);

  const birthDateError = fieldError(validateBirthDate(birthDate));
  const busy = updateProfileMutation.isPending;
  const canSave = name.trim().length > 0 && !birthDateError && !busy;
  const edit = (setter: (v: string) => void) => (v: string) => { setter(v); setMessage(null); };

  async function save() {
    if (!canSave) return;
    setMessage(null);
    try {
      await updateProfileMutation.mutateAsync({
        name: name.trim(),
        address: address.trim(),
        university: university.trim(),
        birthDate: birthDate.trim(),
      });
      setMessage({ kind: 'success', text: 'Profil tersimpan.' });
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err, 'Profil gagal disimpan.') });
    }
  }

  return (
    <Section title="Ubah Profil">
      <Card style={{ gap: space.md }}>
        <TextField label="Nama lengkap" value={name} onChangeText={edit(setName)} autoComplete="name" textContentType="name" autoCapitalize="words" returnKeyType="next" />
        {hasMemberProfile ? (
          <>
            <TextField label="Alamat" value={address} onChangeText={edit(setAddress)} autoComplete="street-address" textContentType="fullStreetAddress" returnKeyType="next" />
            <TextField label="Universitas" value={university} onChangeText={edit(setUniversity)} autoCapitalize="words" returnKeyType="next" />
            <TextField
              label="Tanggal lahir (BB-TT)"
              hint="Contoh: 08-25"
              error={birthDateError}
              value={birthDate}
              onChangeText={edit(setBirthDate)}
              placeholder="08-25"
              keyboardType="numbers-and-punctuation"
              maxLength={5}
            />
          </>
        ) : null}
        <TextField
          label="Nomor WA (dipakai untuk masuk)"
          hint="Untuk mengganti Nomor WA, sampaikan ke Leader CG-mu. Leader akan meneruskannya ke Admin."
          value={user.phone}
          editable={false}
        />
        {message ? <Notice kind={message.kind} text={message.text} /> : null}
        <Button label="Simpan profil" onPress={() => void save()} disabled={!canSave} loading={busy} block />
      </Card>
    </Section>
  );
}

export function PasswordForm() {
  const changePasswordMutation = useChangePasswordMutation();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<Message>(null);
  const busy = changePasswordMutation.isPending;

  const canSave = current.length > 0 && next.length > 0 && confirm.length > 0 && !busy;
  const edit = (setter: (v: string) => void) => (v: string) => { setter(v); setMessage(null); };

  async function save() {
    if (!canSave) return;
    if (next !== confirm) {
      setMessage({ kind: 'error', text: PASSWORD_MISMATCH });
      return;
    }
    setMessage(null);
    try {
      await changePasswordMutation.mutateAsync({ currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setConfirm('');
      setMessage({ kind: 'success', text: 'Kata sandi diubah.' });
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err, 'Kata sandi gagal diubah.') });
    }
  }

  return (
    <Section title="Kata sandi">
      <Card style={{ gap: space.md }}>
        <PasswordField label="Kata sandi saat ini" value={current} onChangeText={edit(setCurrent)} autoComplete="current-password" textContentType="password" returnKeyType="next" />
        <PasswordField label="Kata sandi baru" hint="Minimal 8 karakter, berisi huruf dan angka" value={next} onChangeText={edit(setNext)} autoComplete="new-password" textContentType="newPassword" returnKeyType="next" />
        <PasswordField label="Ulangi kata sandi baru" value={confirm} onChangeText={edit(setConfirm)} autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={() => void save()} />
        {message ? <Notice kind={message.kind} text={message.text} /> : null}
        <Button label="Ubah kata sandi" onPress={() => void save()} disabled={!canSave} loading={busy} block />
      </Card>
    </Section>
  );
}

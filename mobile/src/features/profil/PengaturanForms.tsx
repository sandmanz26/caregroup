import { useState } from 'react';
import { PasswordField } from '@/features/auth/PasswordField';
import type { CareGroup, User } from '@/domain/types';
import { fieldError, validateBirthDate } from '@/domain/validation';
import { useApp } from '@/store';
import { Button, Card, Notice, Section, TextField, space } from '@/ui';

type Message = { kind: 'success' | 'error'; text: string } | null;

const PASSWORD_MISMATCH = 'Kata sandi baru dan ulangannya tidak sama.';

export function ProfileForm({ user, careGroup }: { user: User; careGroup: CareGroup | null }) {
  const { updateProfile } = useApp();
  const member = careGroup?.members.find((m) => m.id === user.memberId);
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState(member?.address ?? '');
  const [university, setUniversity] = useState(member?.university ?? '');
  const [birthDate, setBirthDate] = useState(member?.birthDate ?? '');
  const [message, setMessage] = useState<Message>(null);

  const birthDateError = fieldError(validateBirthDate(birthDate));
  const canSave = name.trim().length > 0 && !birthDateError;
  const edit = (setter: (v: string) => void) => (v: string) => { setter(v); setMessage(null); };

  function save() {
    if (!canSave) return;
    const result = updateProfile({ name: name.trim(), address: address.trim(), university: university.trim(), birthDate: birthDate.trim() });
    setMessage(result.ok ? { kind: 'success', text: 'Profil tersimpan.' } : { kind: 'error', text: result.error });
  }

  return (
    <Section title="Ubah Profil">
      <Card style={{ gap: space.md }}>
        <TextField label="Nama lengkap" value={name} onChangeText={edit(setName)} autoComplete="name" textContentType="name" autoCapitalize="words" returnKeyType="next" />
        {member ? (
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
        <Button label="Simpan profil" onPress={save} disabled={!canSave} block />
      </Card>
    </Section>
  );
}

export function PasswordForm() {
  const { changePassword } = useApp();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState<Message>(null);

  const canSave = current.length > 0 && next.length > 0 && confirm.length > 0;
  const edit = (setter: (v: string) => void) => (v: string) => { setter(v); setMessage(null); };

  async function save() {
    if (!canSave) return;
    if (next !== confirm) {
      setMessage({ kind: 'error', text: PASSWORD_MISMATCH });
      return;
    }
    const result = await changePassword(current, next);
    if (result.ok) {
      setCurrent('');
      setNext('');
      setConfirm('');
      setMessage({ kind: 'success', text: 'Kata sandi diubah.' });
    } else {
      setMessage({ kind: 'error', text: result.error });
    }
  }

  return (
    <Section title="Kata sandi">
      <Card style={{ gap: space.md }}>
        <PasswordField label="Kata sandi saat ini" value={current} onChangeText={edit(setCurrent)} autoComplete="current-password" textContentType="password" returnKeyType="next" />
        <PasswordField label="Kata sandi baru" hint="Minimal 8 karakter, berisi huruf dan angka" value={next} onChangeText={edit(setNext)} autoComplete="new-password" textContentType="newPassword" returnKeyType="next" />
        <PasswordField label="Ulangi kata sandi baru" value={confirm} onChangeText={edit(setConfirm)} autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={save} />
        {message ? <Notice kind={message.kind} text={message.text} /> : null}
        <Button label="Ubah kata sandi" onPress={save} disabled={!canSave} block />
      </Card>
    </Section>
  );
}

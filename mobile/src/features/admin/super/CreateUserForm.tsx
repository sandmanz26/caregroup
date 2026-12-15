import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { Button, OneTimeSecret, SelectField, TextField, type Option } from '@/ui';
import { roleLabels } from '@/domain/data/seed';
import type { CareGroup, Role } from '@/domain/types';
import { fieldError, phoneError, validateName } from '@/domain/validation';
import { useApp } from '@/store';
import { DismissibleNotice } from '../components/DismissibleNotice';
import { FormCard } from '../components/FormCard';
import { useFormState } from '../hooks/useFormState';
import { hasErrors } from '../lib/validation';

const ROLES: Role[] = ['jemaat', 'admin', 'coach', 'super_admin'];
const INITIAL = { name: '', phone: '' };

export function CreateUserForm({ careGroups }: { careGroups: CareGroup[] }) {
  const { createUser } = useApp();
  const { values, set, reset } = useFormState(INITIAL);
  const [role, setRole] = useState<Role>('jemaat');
  const [careGroupId, setCareGroupId] = useState(careGroups[0]?.id ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [info, setInfo] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [secret, setSecret] = useState<{ password: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const roleOptions = useMemo<Option<Role>[]>(() => ROLES.map((r) => ({ value: r, label: roleLabels[r] })), []);
  const groupOptions = useMemo<Option[]>(() => careGroups.map((g) => ({ value: g.id, label: g.name })), [careGroups]);
  const errors = {
    name: values.name.trim() ? fieldError(validateName(values.name)) : 'Nama wajib diisi.',
    phone: phoneError(values.phone),
  };

  async function handleCreate() {
    if (busy) return;
    setSubmitted(true);
    setInfo(null);
    setSecret(null);
    if (hasErrors(errors)) return;
    const name = values.name.trim();
    setBusy(true);
    try {
      const result = await createUser({ name, phone: values.phone.trim(), role, careGroupId: role === 'jemaat' ? careGroupId : null });
      if (result.ok) {
        setInfo({ kind: 'success', text: `${name} berhasil dibuat.` });
        setSecret({ password: result.password, name });
        reset();
        setSubmitted(false);
      } else {
        setInfo({ kind: 'error', text: result.error });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormCard title="Buat User Baru">
      <TextField label="Nama" value={values.name} onChangeText={set('name')} error={submitted ? errors.name : null} autoCapitalize="words" />
      <TextField label="Nomor WA" hint="Contoh: 0812-3456-7890" value={values.phone} onChangeText={set('phone')} error={submitted ? errors.phone : null} keyboardType="phone-pad" autoComplete="tel" autoCorrect={false} />
      <SelectField label="Peran" value={role} onChange={setRole} options={roleOptions} />
      {role === 'jemaat' ? <SelectField label="Care Group" value={careGroupId} onChange={setCareGroupId} options={groupOptions} /> : null}
      <Button label="Buat User" icon={Plus} block onPress={handleCreate} loading={busy} />
      {info ? <DismissibleNotice kind={info.kind} text={info.text} onDismiss={() => setInfo(null)} /> : null}
      <OneTimeSecret value={secret?.password ?? null} caption={secret?.name} onClear={() => setSecret(null)} />
    </FormCard>
  );
}

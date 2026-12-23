import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { useMetaQuery } from '@/application/meta/queries';
import { useCreateUserMutation } from '@/application/user/queries';
import { Button, OneTimeSecret, SelectField, TextField, type Option } from '@/ui';
import type { CareGroup, Role } from '@/domain/types';
import { fieldError, phoneError, validateName } from '@/domain/validation';
import { DismissibleNotice } from '../components/DismissibleNotice';
import { FormCard } from '../components/FormCard';
import { useFormState } from '../hooks/useFormState';
import { hasErrors } from '../lib/validation';

const ROLES: Role[] = ['jemaat', 'admin', 'coach', 'super_admin'];
const INITIAL = { name: '', phone: '' };

export function CreateUserForm({ careGroups }: { careGroups: CareGroup[] }) {
  const { data: meta } = useMetaQuery();
  const createUser = useCreateUserMutation();
  const { values, set, reset } = useFormState(INITIAL);
  const [role, setRole] = useState<Role>('jemaat');
  const [careGroupId, setCareGroupId] = useState(careGroups[0]?.id ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [info, setInfo] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [secret, setSecret] = useState<{ password: string; name: string } | null>(null);

  const roleOptions = useMemo<Option<Role>[]>(
    () => ROLES.map((r) => ({ value: r, label: meta?.roleLabels[r] ?? r })),
    [meta?.roleLabels],
  );
  const groupOptions = useMemo<Option[]>(() => careGroups.map((g) => ({ value: g.id, label: g.name })), [careGroups]);
  const errors = {
    name: values.name.trim() ? fieldError(validateName(values.name)) : 'Nama wajib diisi.',
    phone: phoneError(values.phone),
  };

  async function handleCreate() {
    if (createUser.isPending) return;
    setSubmitted(true);
    setInfo(null);
    setSecret(null);
    if (hasErrors(errors)) return;
    const name = values.name.trim();
    try {
      const result = await createUser.mutateAsync({
        name,
        phone: values.phone.trim(),
        role,
        careGroupId: role === 'jemaat' ? careGroupId : null,
      });
      setInfo({ kind: 'success', text: `${name} berhasil dibuat.` });
      setSecret({ password: result.temporaryPassword, name });
      reset();
      setSubmitted(false);
    } catch (err) {
      setInfo({ kind: 'error', text: err instanceof Error && err.message.trim() ? err.message : 'User gagal dibuat.' });
    }
  }

  return (
    <FormCard title="Buat User Baru">
      <TextField label="Nama" value={values.name} onChangeText={set('name')} error={submitted ? errors.name : null} autoCapitalize="words" />
      <TextField label="Nomor WA" hint="Contoh: 0812-3456-7890" value={values.phone} onChangeText={set('phone')} error={submitted ? errors.phone : null} keyboardType="phone-pad" autoComplete="tel" autoCorrect={false} />
      <SelectField label="Peran" value={role} onChange={setRole} options={roleOptions} />
      {role === 'jemaat' ? <SelectField label="Care Group" value={careGroupId} onChange={setCareGroupId} options={groupOptions} /> : null}
      <Button label="Buat User" icon={Plus} block onPress={() => void handleCreate()} loading={createUser.isPending} />
      {info ? <DismissibleNotice kind={info.kind} text={info.text} onDismiss={() => setInfo(null)} /> : null}
      <OneTimeSecret value={secret?.password ?? null} caption={secret?.name} onClear={() => setSecret(null)} />
    </FormCard>
  );
}

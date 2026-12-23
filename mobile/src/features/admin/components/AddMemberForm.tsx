import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { useAddMemberMutation } from '@/application/care-group/mutations';
import { Button, Notice, SelectField, TextField, type Option } from '@/ui';
import type { CareGroup } from '@/domain/types';
import { phoneError } from '@/domain/validation';
import { useFormState } from '../hooks/useFormState';
import { hasErrors, required, validateBirthDate } from '../lib/validation';
import { FormCard } from './FormCard';

interface AddMemberFormProps {
  title: string;
  /** Leader: the fixed group. Super Admin: omit and pass `groups` to pick one. */
  groupId?: string;
  groups?: CareGroup[];
  withBirthDate?: boolean;
}

const INITIAL = { name: '', phone: '', address: '', university: '', birthDate: '' };

/** Adds a member (no login account) to a Care Group. */
export function AddMemberForm({ title, groupId, groups = [], withBirthDate }: AddMemberFormProps) {
  const addMember = useAddMemberMutation();
  const { values, set, reset } = useFormState(INITIAL);
  const [pickedGroup, setPickedGroup] = useState(groups[0]?.id ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const [error, setError] = useState('');

  const groupOptions = useMemo<Option[]>(() => groups.map((g) => ({ value: g.id, label: g.name })), [groups]);
  const targetId = groupId ?? pickedGroup;
  const errors = {
    name: required(values.name, 'Nama wajib diisi.'),
    phone: phoneError(values.phone, { required: false }),
    group: targetId ? null : 'Pilih Care Group.',
    birthDate: withBirthDate ? validateBirthDate(values.birthDate) : null,
  };

  async function handleSubmit() {
    setSubmitted(true);
    setAdded(null);
    setError('');
    if (hasErrors(errors)) return;
    const name = values.name.trim();
    try {
      await addMember.mutateAsync({
        groupId: targetId,
        input: {
          name,
          ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
          ...(values.address.trim() ? { address: values.address.trim() } : {}),
          ...(values.university.trim() ? { university: values.university.trim() } : {}),
          ...(withBirthDate && values.birthDate.trim() ? { birthDate: values.birthDate.trim() } : {}),
        },
      });
      setAdded(name);
      reset();
      setSubmitted(false);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Anggota gagal ditambahkan.');
    }
  }

  const err = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  return (
    <FormCard title={title}>
      <TextField label="Nama" value={values.name} onChangeText={set('name')} error={err('name')} autoCapitalize="words" />
      <TextField label="No. HP (opsional)" hint="Contoh: 0812-3456-7890" value={values.phone} onChangeText={set('phone')} error={err('phone')} keyboardType="phone-pad" autoComplete="tel" autoCorrect={false} />
      <TextField label="Alamat (opsional)" value={values.address} onChangeText={set('address')} />
      <TextField label="Universitas (opsional)" value={values.university} onChangeText={set('university')} />
      {withBirthDate ? (
        <TextField
          label="Tanggal Lahir (opsional, format BB-TT misal 08-20)"
          value={values.birthDate}
          onChangeText={set('birthDate')}
          placeholder="08-20"
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          error={err('birthDate')}
        />
      ) : null}
      {!groupId ? <SelectField label="Care Group" value={pickedGroup} onChange={setPickedGroup} options={groupOptions} error={err('group')} /> : null}
      {error ? <Notice kind="error" text={error} /> : null}
      <Button label="Tambah" icon={Plus} block loading={addMember.isPending} onPress={() => void handleSubmit()} />
      {added ? <Notice kind="success" text={`${added} ditambahkan.`} /> : null}
    </FormCard>
  );
}

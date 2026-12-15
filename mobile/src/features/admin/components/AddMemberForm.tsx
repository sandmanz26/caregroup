import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { Button, Notice, SelectField, TextField, type Option } from '@/ui';
import type { CareGroup } from '@/domain/types';
import { phoneError } from '@/domain/validation';
import { useApp } from '@/store';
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
  const { addMemberToGroup } = useApp();
  const { values, set, reset } = useFormState(INITIAL);
  const [pickedGroup, setPickedGroup] = useState(groups[0]?.id ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  const groupOptions = useMemo<Option[]>(() => groups.map((g) => ({ value: g.id, label: g.name })), [groups]);
  const targetId = groupId ?? pickedGroup;
  const errors = {
    name: required(values.name, 'Nama wajib diisi.'),
    phone: phoneError(values.phone, { required: false }),
    group: targetId ? null : 'Pilih Care Group.',
    birthDate: withBirthDate ? validateBirthDate(values.birthDate) : null,
  };

  function handleSubmit() {
    setSubmitted(true);
    setAdded(null);
    if (hasErrors(errors)) return;
    addMemberToGroup(targetId, {
      name: values.name.trim(),
      phone: values.phone.trim(),
      address: values.address.trim(),
      university: values.university.trim(),
      birthDate: withBirthDate ? values.birthDate.trim() : undefined,
    });
    setAdded(values.name.trim());
    reset();
    setSubmitted(false);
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
      <Button label="Tambah" icon={Plus} block onPress={handleSubmit} />
      {added ? <Notice kind="success" text={`${added} ditambahkan.`} /> : null}
    </FormCard>
  );
}

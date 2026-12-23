import { useState } from 'react';
import { Button, Notice, TextField } from '@/ui';
import { Save } from 'lucide-react-native';
import { useFlash } from '../hooks/useFlash';
import { FormCard } from './FormCard';

interface SaveTextCardProps {
  title: string;
  description: string;
  fieldLabel: string;
  initial: string;
  onSave: (value: string) => void | Promise<void>;
  placeholder?: string;
}

/** Single multiline field with a Simpan button and a transient "Tersimpan." confirmation. */
export function SaveTextCard({ title, description, fieldLabel, initial, onSave, placeholder }: SaveTextCardProps) {
  const [value, setValue] = useState(initial);
  const [saved, flash] = useFlash();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await onSave(value.trim());
      flash();
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Gagal menyimpan.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormCard title={title} description={description}>
      <TextField
        accessibilityLabel={fieldLabel}
        value={value}
        onChangeText={(v) => { setValue(v); setError(''); }}
        placeholder={placeholder}
        multiline
        style={{ minHeight: 120 }}
      />
      <Button label="Simpan" icon={Save} block loading={busy} onPress={() => void save()} />
      {saved ? <Notice kind="success" text="Tersimpan." /> : null}
      {error ? <Notice kind="error" text={error} /> : null}
    </FormCard>
  );
}

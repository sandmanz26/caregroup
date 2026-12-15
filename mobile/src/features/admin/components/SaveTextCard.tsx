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
  onSave: (value: string) => void;
  placeholder?: string;
}

/** Single multiline field with a Simpan button and a transient "Tersimpan." confirmation. */
export function SaveTextCard({ title, description, fieldLabel, initial, onSave, placeholder }: SaveTextCardProps) {
  const [value, setValue] = useState(initial);
  const [saved, flash] = useFlash();
  return (
    <FormCard title={title} description={description}>
      <TextField
        accessibilityLabel={fieldLabel}
        value={value}
        onChangeText={setValue}
        placeholder={placeholder}
        multiline
        style={{ minHeight: 120 }}
      />
      <Button label="Simpan" icon={Save} block onPress={() => { onSave(value.trim()); flash(); }} />
      {saved ? <Notice kind="success" text="Tersimpan." /> : null}
    </FormCard>
  );
}

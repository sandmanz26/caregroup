import { TextField } from '@/ui';

/** "HH:MM" text input; validation message comes from the form. */
export function TimeField({ label = 'Jam', value, onChangeText, error, placeholder = '19:00' }: {
  label?: string; value: string; onChangeText: (v: string) => void; error?: string | null; placeholder?: string;
}) {
  return (
    <TextField
      label={label}
      value={value}
      onChangeText={onChangeText}
      error={error}
      placeholder={placeholder}
      keyboardType="numbers-and-punctuation"
      maxLength={5}
      autoCorrect={false}
    />
  );
}

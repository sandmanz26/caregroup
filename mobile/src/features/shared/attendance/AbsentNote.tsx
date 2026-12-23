import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { colors, space, Text, TextField } from '@/ui';
import { useUpdateAttendanceMutation } from '@/application/care-group/mutations';

/** Quiet period after the last keystroke before the note is saved. */
export const NOTE_SAVE_DEBOUNCE_MS = 700;

interface AbsentNoteProps {
  groupId: string;
  meetingId: string;
  memberId: string;
  memberName: string;
  note: string | undefined;
  /** The viewer may edit now (role permission AND the 14-day window still open). */
  editable: boolean;
}

/**
 * Optional reason for an absence ("Sakit", "Izin"). Saved a moment after typing stops, when the field
 * loses focus, and when the row goes away (so leaving the screen or marking the member present never
 * drops a half-typed note). Read-only text when not editable.
 */
export function AbsentNote({ groupId, meetingId, memberId, memberName, note, editable }: AbsentNoteProps) {
  const updateAttendance = useUpdateAttendanceMutation();
  const [value, setValue] = useState(note ?? '');
  const latest = useRef(value);
  const saved = useRef(note ?? '');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useRef(updateAttendance.mutate);
  useEffect(() => {
    save.current = updateAttendance.mutate;
  }, [updateAttendance.mutate]);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (latest.current === saved.current) return;
    saved.current = latest.current;
    save.current({
      groupId,
      meetingId,
      memberId,
      input: { note: latest.current.trim() || null },
    });
  }, [groupId, meetingId, memberId]);

  // Flush on unmount (also covers the row being replaced when the member is marked present).
  useEffect(() => flush, [flush]);

  function onChange(next: string) {
    latest.current = next;
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, NOTE_SAVE_DEBOUNCE_MS);
  }

  if (!editable) {
    return note ? (
      <Text variant="footnote" color={colors.textTertiary} style={{ marginLeft: 42, marginBottom: space.sm, fontStyle: 'italic' }}>Keterangan: {note}</Text>
    ) : null;
  }
  return (
    <View style={{ marginLeft: 42, marginBottom: space.sm }}>
      <TextField
        accessibilityLabel={`Keterangan tidak hadir ${memberName}`}
        value={value}
        onChangeText={onChange}
        onBlur={flush}
        onEndEditing={flush}
        placeholder="Keterangan (opsional, misal: Sakit)"
        maxLength={200}
        returnKeyType="done"
        style={{ minHeight: 44 }}
      />
    </View>
  );
}

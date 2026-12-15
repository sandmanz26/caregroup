import { useState } from 'react';
import { View } from 'react-native';
import { pelayananRoles } from '@/domain/data/seed';
import { formatShortDate } from '@/domain/logic';
import type { User } from '@/domain/types';
import { useApp } from '@/store';
import { Badge, Button, Card, List, ListRow, Notice, RadioCard, Section, Text, TextField, colors, space } from '@/ui';

function ApplyForm() {
  const { submitServiceApplication } = useApp();
  const [roleId, setRoleId] = useState('');
  const [reason, setReason] = useState('');
  const [availability, setAvailability] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const role = pelayananRoles.find((r) => r.id === roleId);
  const canSubmit = !!role && reason.trim().length > 0 && availability.trim().length > 0;
  const edit = (setter: (v: string) => void) => (v: string) => { setter(v); setSubmitted(false); };

  function submit() {
    if (!role || !canSubmit) return;
    submitServiceApplication({ roleId: role.id, roleName: role.name, reason: reason.trim(), availability: availability.trim() });
    setRoleId('');
    setReason('');
    setAvailability('');
    setSubmitted(true);
  }

  return (
    <Section title="Ajukan Pelayanan">
      <Card style={{ gap: space.lg }}>
        <Text variant="callout" color={colors.textSecondary}>Pilih pelayanan yang ingin kamu ambil, lalu ceritakan alasanmu.</Text>
        <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
          {pelayananRoles.map((r) => (
            <RadioCard
              key={r.id}
              title={r.name}
              description={r.desc}
              selected={roleId === r.id}
              onPress={() => { setRoleId(r.id); setSubmitted(false); }}
            />
          ))}
        </View>
        <TextField
          label="Alasan & Motivasi"
          value={reason}
          onChangeText={edit(setReason)}
          multiline
          placeholder="Mengapa kamu ingin mengambil pelayanan ini?"
        />
        <TextField
          label="Kesibukan Saat Ini"
          value={availability}
          onChangeText={edit(setAvailability)}
          multiline
          placeholder="Ceritakan jadwal/kesibukanmu supaya Leader bisa menyesuaikan."
        />
        {submitted ? <Notice kind="success" text="Pengajuan terkirim" /> : null}
        <Button label="Kirim Pengajuan" onPress={submit} disabled={!canSubmit} block />
      </Card>
    </Section>
  );
}

function History({ user }: { user: User }) {
  const { serviceApplications } = useApp();
  const mine = user.memberId ? serviceApplications.filter((a) => a.memberId === user.memberId) : [];
  if (mine.length === 0) return null;
  return (
    <Section title="Riwayat Pengajuanmu">
      <Card style={{ paddingVertical: space.xs }}>
        <List>
          {mine.map((a) => (
            <ListRow
              key={a.id}
              title={a.roleName}
              subtitle={formatShortDate(a.date)}
              trailing={<Badge label={a.reviewed ? 'Sudah ditinjau' : 'Menunggu'} tone={a.reviewed ? 'green' : 'ink'} />}
            />
          ))}
        </List>
      </Card>
    </Section>
  );
}

export function ApplySection({ user }: { user: User }) {
  return (
    <>
      <ApplyForm />
      <History user={user} />
    </>
  );
}

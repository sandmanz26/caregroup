import { useState } from 'react';
import { View } from 'react-native';
import { useMetaQuery } from '@/application/meta/queries';
import { useServiceApplicationsQuery, useSubmitServiceApplicationMutation } from '@/application/service-application/queries';
import type { AuthenticatedUser } from '@/domain/entities/auth';
import { formatShortDate } from '@/domain/logic';
import type { SdaRole } from '@/domain/types';
import { Badge, Button, Card, List, ListRow, Notice, RadioCard, Section, Text, TextField, colors, space } from '@/ui';

function ApplyForm({ roles }: { roles: SdaRole[] }) {
  const submitApplication = useSubmitServiceApplicationMutation();
  const [roleId, setRoleId] = useState('');
  const [reason, setReason] = useState('');
  const [availability, setAvailability] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const role = roles.find((r) => r.id === roleId);
  const canSubmit = !!role && reason.trim().length > 0 && availability.trim().length > 0 && !submitApplication.isPending;
  const edit = (setter: (v: string) => void) => (v: string) => { setter(v); setSubmitted(false); setError(''); };

  async function submit() {
    if (!role || !canSubmit) return;
    setError('');
    try {
      await submitApplication.mutateAsync({
        roleId: role.id,
        reason: reason.trim(),
        availability: availability.trim(),
      });
      setRoleId('');
      setReason('');
      setAvailability('');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Pengajuan gagal dikirim.');
    }
  }

  return (
    <Section title="Ajukan Pelayanan">
      <Card style={{ gap: space.lg }}>
        <Text variant="callout" color={colors.textSecondary}>Pilih pelayanan yang ingin kamu ambil, lalu ceritakan alasanmu.</Text>
        <View style={{ gap: space.sm }} accessibilityRole="radiogroup">
          {roles.map((r) => (
            <RadioCard
              key={r.id}
              title={r.name}
              description={r.desc}
              selected={roleId === r.id}
              onPress={() => { setRoleId(r.id); setSubmitted(false); setError(''); }}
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
        {error ? <Notice kind="error" text={error} /> : null}
        {submitted ? <Notice kind="success" text="Pengajuan terkirim" /> : null}
        <Button label="Kirim Pengajuan" loading={submitApplication.isPending} onPress={() => void submit()} disabled={!canSubmit} block />
      </Card>
    </Section>
  );
}

function History({ user }: { user: AuthenticatedUser }) {
  const { data: applications = [] } = useServiceApplicationsQuery();
  const mine = user.memberId ? applications.filter((a) => a.memberId === user.memberId) : applications;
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

export function ApplySection({ user }: { user: AuthenticatedUser }) {
  const metaQuery = useMetaQuery();
  const roles = metaQuery.data?.pelayananRoles ?? [];
  return (
    <>
      <ApplyForm roles={roles} />
      <History user={user} />
    </>
  );
}

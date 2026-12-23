import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useApprovePendingMutation, usePendingRegistrationsQuery, useRejectPendingMutation } from '@/application/user/queries';
import { Badge, Button, Card, colors, OneTimeSecret, SelectField, space, Text, type Option } from '@/ui';
import { formatShortDate } from '@/domain/logic';
import type { CareGroup, PendingRegistration } from '@/domain/types';
import { DismissibleNotice } from '../components/DismissibleNotice';

type Info = { kind: 'success' | 'error'; text: string };

function PendingRow({ pending, options, busy, onApprove, onReject }: {
  pending: PendingRegistration;
  options: Option[];
  busy: boolean;
  onApprove: (careGroupId: string) => void;
  onReject: () => void;
}) {
  const [careGroupId, setCareGroupId] = useState('');
  return (
    <View style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{pending.name}</Text>
          <Text variant="footnote" color={colors.textTertiary}>{pending.phone} · Mendaftar {formatShortDate(pending.date)}</Text>
        </View>
        <Badge label="Pending" tone="orange" />
      </View>
      <SelectField label="Care Group" value={careGroupId} onChange={setCareGroupId} options={options} placeholder="Pilih Care Group..." sheetTitle={`Care Group untuk ${pending.name}`} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Button label="Setujui" block disabled={!careGroupId || busy} accessibilityHint={`Setujui pendaftaran ${pending.name}`} onPress={() => onApprove(careGroupId)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Tolak" variant="secondary" block disabled={busy} accessibilityHint={`Tolak pendaftaran ${pending.name}`} onPress={onReject} />
        </View>
      </View>
    </View>
  );
}

/** Self-registrations waiting for approval; approving places the person in a CG and shows the generated password. */
export function PendingRegistrationsCard({ careGroups }: { careGroups: CareGroup[] }) {
  const { data: pendingRegistrations = [] } = usePendingRegistrationsQuery();
  const approve = useApprovePendingMutation();
  const reject = useRejectPendingMutation();
  const [info, setInfo] = useState<Info | null>(null);
  const [secret, setSecret] = useState<{ password: string; name: string } | null>(null);
  const options = useMemo<Option[]>(() => careGroups.map((g) => ({ value: g.id, label: g.name })), [careGroups]);

  async function handleApprove(pending: PendingRegistration, careGroupId: string) {
    setInfo(null);
    setSecret(null);
    try {
      const result = await approve.mutateAsync({ id: pending.id, careGroupId });
      setInfo({ kind: 'success', text: `${pending.name} disetujui.` });
      setSecret({ password: result.temporaryPassword, name: pending.name });
    } catch (err) {
      setSecret(null);
      setInfo({ kind: 'error', text: err instanceof Error && err.message.trim() ? err.message : 'Pendaftaran gagal disetujui.' });
    }
  }

  async function handleReject(pendingId: string) {
    setInfo(null);
    setSecret(null);
    try {
      await reject.mutateAsync(pendingId);
    } catch (err) {
      setInfo({ kind: 'error', text: err instanceof Error && err.message.trim() ? err.message : 'Pendaftaran gagal ditolak.' });
    }
  }

  if (pendingRegistrations.length === 0 && !info && !secret) return null;
  const busy = approve.isPending || reject.isPending;
  return (
    <Card style={{ gap: space.lg }}>
      <Text variant="headline" accessibilityRole="header">Pendaftar Baru · Menunggu Persetujuan</Text>
      {pendingRegistrations.map((p) => (
        <PendingRow
          key={p.id}
          pending={p}
          options={options}
          busy={busy}
          onApprove={(cg) => void handleApprove(p, cg)}
          onReject={() => void handleReject(p.id)}
        />
      ))}
      {info ? <DismissibleNotice kind={info.kind} text={info.text} onDismiss={() => setInfo(null)} /> : null}
      <OneTimeSecret value={secret?.password ?? null} caption={secret?.name} onClear={() => setSecret(null)} />
    </Card>
  );
}

import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Badge, Button, Card, colors, OneTimeSecret, SelectField, space, Text, type Option } from '@/ui';
import { formatShortDate } from '@/domain/logic';
import type { CareGroup, PendingRegistration } from '@/domain/types';
import { useApp } from '@/store';
import { DismissibleNotice } from '../components/DismissibleNotice';

type Info = { kind: 'success' | 'error'; text: string };

function PendingRow({ pending, options, onApprove, onReject }: {
  pending: PendingRegistration; options: Option[]; onApprove: (careGroupId: string) => void; onReject: () => void;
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
          <Button label="Setujui" block disabled={!careGroupId} accessibilityHint={`Setujui pendaftaran ${pending.name}`} onPress={() => onApprove(careGroupId)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label="Tolak" variant="secondary" block accessibilityHint={`Tolak pendaftaran ${pending.name}`} onPress={onReject} />
        </View>
      </View>
    </View>
  );
}

/** Self-registrations waiting for approval; approving places the person in a CG and shows the generated password. */
export function PendingRegistrationsCard({ careGroups }: { careGroups: CareGroup[] }) {
  const { pendingRegistrations, approvePendingRegistration, rejectPendingRegistration } = useApp();
  const [info, setInfo] = useState<Info | null>(null);
  const [secret, setSecret] = useState<{ password: string; name: string } | null>(null);
  const options = useMemo<Option[]>(() => careGroups.map((g) => ({ value: g.id, label: g.name })), [careGroups]);

  async function handleApprove(pending: PendingRegistration, careGroupId: string) {
    const result = await approvePendingRegistration(pending.id, careGroupId);
    if (result.ok) {
      setInfo({ kind: 'success', text: `${pending.name} disetujui.` });
      setSecret({ password: result.password, name: pending.name });
    } else {
      setSecret(null);
      setInfo({ kind: 'error', text: result.error });
    }
  }

  if (pendingRegistrations.length === 0 && !info && !secret) return null;
  return (
    <Card style={{ gap: space.lg }}>
      <Text variant="headline" accessibilityRole="header">Pendaftar Baru · Menunggu Persetujuan</Text>
      {pendingRegistrations.map((p) => (
        <PendingRow
          key={p.id}
          pending={p}
          options={options}
          onApprove={(cg) => handleApprove(p, cg)}
          onReject={() => { setInfo(null); setSecret(null); rejectPendingRegistration(p.id); }}
        />
      ))}
      {info ? <DismissibleNotice kind={info.kind} text={info.text} onDismiss={() => setInfo(null)} /> : null}
      <OneTimeSecret value={secret?.password ?? null} caption={secret?.name} onClear={() => setSecret(null)} />
    </Card>
  );
}

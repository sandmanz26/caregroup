import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useCareGroupDirectoryQuery } from '@/application/care-group/queries';
import { useCreateTransferMutation, useTransfersQuery } from '@/application/transfer/queries';
import { Badge, Button, colors, List, ListRow, Notice, SelectField, space, TextField, type Option } from '@/ui';
import { formatShortDate } from '@/domain/logic';
import type { CareGroup } from '@/domain/types';
import { FormCard } from '../components/FormCard';
import { TRANSFER_LABEL, TRANSFER_TONE } from '../lib/labels';

/** Member tells the Leader → Leader forwards to Admin Utama → Admin moves the member. */
export function TransferRequestCard({ group }: { group: CareGroup }) {
  const { data: directory = [] } = useCareGroupDirectoryQuery();
  const { data: transferRequests = [] } = useTransfersQuery();
  const createTransfer = useCreateTransferMutation();
  const [memberId, setMemberId] = useState('');
  const [toGroupId, setToGroupId] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const mine = useMemo(() => transferRequests.filter((r) => r.fromGroupId === group.id), [transferRequests, group.id]);
  const memberOptions = useMemo<Option[]>(() => group.members.filter((m) => m.role !== 'Leader').map((m) => ({ value: m.id, label: m.name })), [group.members]);
  const targetOptions = useMemo<Option[]>(
    () => directory.filter((g) => g.id !== group.id).map((g) => ({ value: g.id, label: g.name })),
    [directory, group.id],
  );

  async function handleSubmit() {
    setSubmitted(true);
    setMessage(null);
    if (!memberId || !toGroupId) return;
    try {
      await createTransfer.mutateAsync({ memberId, toGroupId, reason: reason.trim() });
      setMemberId('');
      setToGroupId('');
      setReason('');
      setSubmitted(false);
      setMessage({ kind: 'success', text: 'Permintaan diteruskan ke Admin Utama.' });
    } catch (err) {
      setMessage({ kind: 'error', text: err instanceof Error && err.message.trim() ? err.message : 'Permintaan gagal dikirim.' });
    }
  }

  return (
    <FormCard title="Permintaan Pindah CG" description="Kalau anggota ingin pindah Care Group, teruskan ke Admin Utama — Admin yang memindahkannya.">
      <SelectField label="Anggota" value={memberId} onChange={(v) => { setMemberId(v); setMessage(null); }} options={memberOptions} placeholder="Pilih anggota…" error={submitted && !memberId ? 'Pilih anggota.' : null} />
      <SelectField label="Pindah ke" value={toGroupId} onChange={(v) => { setToGroupId(v); setMessage(null); }} options={targetOptions} placeholder="Pilih Care Group…" error={submitted && !toGroupId ? 'Pilih Care Group tujuan.' : null} />
      <TextField label="Alasan (opsional)" value={reason} onChangeText={setReason} placeholder="Pindah rumah, jadwal bentrok, dst." />
      <Button label="Teruskan ke Admin" block loading={createTransfer.isPending} onPress={() => void handleSubmit()} />
      {message ? <Notice kind={message.kind} text={message.text} /> : null}
      {mine.length > 0 ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.separator, paddingTop: space.xs }}>
          <List>
            {mine.map((r) => (
              <ListRow
                key={r.id}
                title={`${r.memberName} → ${r.toGroupName}`}
                subtitle={`${formatShortDate(r.date)}${r.reason ? ` · ${r.reason}` : ''}`}
                trailing={<Badge label={TRANSFER_LABEL[r.status]} tone={TRANSFER_TONE[r.status]} />}
              />
            ))}
          </List>
        </View>
      ) : null}
    </FormCard>
  );
}

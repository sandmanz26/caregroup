import { useState } from 'react';
import { ArrowUpCircle } from 'lucide-react-native';
import { usePromoteMemberMutation } from '@/application/care-group/mutations';
import { Button, Card, colors, List, OneTimeSecret, Section, space, Text } from '@/ui';
import { nextPromotionRole } from '@/domain/logic';
import type { CareGroup, Member } from '@/domain/types';
import { AddMemberForm } from '../components/AddMemberForm';
import { DismissibleNotice } from '../components/DismissibleNotice';
import { Stack } from '../components/FormCard';
import { MemberDetailRow } from '../components/MemberDetailRow';
import { MemberDetailSheet } from '../components/MemberDetailSheet';
import { TransferRequestCard } from './TransferRequestCard';

type PromoteNotice = { kind: 'success' | 'error'; text: string };

export function PesertaTab({ group }: { group: CareGroup }) {
  const promote = usePromoteMemberMutation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<PromoteNotice | null>(null);
  const [secret, setSecret] = useState<{ password: string; name: string } | null>(null);

  const selected: Member | null = group.members.find((m) => m.id === selectedId) ?? null;
  const next = selected ? nextPromotionRole(selected.role) : null;

  async function handlePromote(member: Member) {
    if (promote.isPending) return;
    setSecret(null);
    try {
      const result = await promote.mutateAsync({ groupId: group.id, memberId: member.id });
      if (result.grant && !result.grant.alreadyHadAccount) {
        setNotice({
          kind: 'success',
          text: `${member.name} dinaikkan ke ${result.newRole}. Akun Ketua Komsel baru dibuat — Nomor WA: ${member.phone}.`,
        });
        if (result.grant.password) setSecret({ password: result.grant.password, name: member.name });
      } else if (result.grant) {
        setNotice({
          kind: 'success',
          text: `${member.name} dinaikkan ke ${result.newRole}. Akun yang sudah ada kini punya akses Panel Admin.`,
        });
      } else {
        setNotice({ kind: 'success', text: `${member.name} dinaikkan ke ${result.newRole}.` });
      }
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof Error && err.message.trim() ? err.message : 'Anggota gagal dinaikkan.',
      });
    }
  }

  return (
    <Stack>
      {notice ? <DismissibleNotice kind={notice.kind} text={notice.text} onDismiss={() => setNotice(null)} /> : null}
      {!selected ? <OneTimeSecret value={secret?.password ?? null} caption={secret?.name} onClear={() => setSecret(null)} /> : null}

      <TransferRequestCard group={group} />
      <AddMemberForm title="Tambah Peserta" groupId={group.id} withBirthDate />

      <Section title={`${group.members.length} Anggota`}>
        <Card style={{ gap: space.xs }}>
          <Text variant="footnote" color={colors.textTertiary}>Sentuh nama untuk melihat data kontak & menaikkan status.</Text>
          <List>
            {group.members.map((m) => (
              <MemberDetailRow key={m.id} member={m} onPress={() => { setNotice(null); setSecret(null); setSelectedId(m.id); }} />
            ))}
          </List>
        </Card>
      </Section>

      <MemberDetailSheet member={selected} onClose={() => setSelectedId(null)}>
        {selected && notice ? <DismissibleNotice kind={notice.kind} text={notice.text} onDismiss={() => setNotice(null)} /> : null}
        {selected ? <OneTimeSecret value={secret?.password ?? null} caption={secret?.name} onClear={() => setSecret(null)} /> : null}
        {selected && selected.role !== 'Leader' && next ? (
          <Button
            label={`Naikkan ke ${next}`}
            icon={ArrowUpCircle}
            variant="secondary"
            block
            loading={promote.isPending}
            onPress={() => void handlePromote(selected)}
          />
        ) : null}
        {selected && selected.role === 'Kandidat Leader' ? (
          <Text variant="footnote" color={colors.textTertiary}>Sudah Kandidat Leader — perubahan ke Leader dilakukan Super Admin.</Text>
        ) : null}
      </MemberDetailSheet>
    </Stack>
  );
}

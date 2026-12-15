import { useRef, useState } from 'react';
import { ArrowUpCircle } from 'lucide-react-native';
import { Button, Card, colors, List, OneTimeSecret, Section, space, Text } from '@/ui';
import { nextPromotionRole } from '@/domain/logic';
import type { CareGroup, Member } from '@/domain/types';
import { useApp } from '@/store';
import { AddMemberForm } from '../components/AddMemberForm';
import { DismissibleNotice } from '../components/DismissibleNotice';
import { Stack } from '../components/FormCard';
import { MemberDetailRow } from '../components/MemberDetailRow';
import { MemberDetailSheet } from '../components/MemberDetailSheet';
import { TransferRequestCard } from './TransferRequestCard';

type PromoteNotice = { kind: 'success' | 'error'; text: string };

export function PesertaTab({ group }: { group: CareGroup }) {
  const { promoteMember } = useApp();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<PromoteNotice | null>(null);
  const [secret, setSecret] = useState<{ password: string; name: string } | null>(null);

  const selected: Member | null = group.members.find((m) => m.id === selectedId) ?? null;
  const next = selected ? nextPromotionRole(selected.role) : null;

  const promoting = useRef(false);

  async function handlePromote(member: Member) {
    if (promoting.current) return; // hashing the new login takes a moment; ignore double taps
    promoting.current = true;
    let result;
    try {
      result = await promoteMember(group.id, member.id);
    } finally {
      promoting.current = false;
    }
    setSecret(null);
    if (!result.ok) {
      setNotice({ kind: 'error', text: result.error });
    } else if (result.grant && !result.grant.alreadyHadAccount) {
      setNotice({
        kind: 'success',
        text: `${member.name} dinaikkan ke ${result.newRole}. Akun Ketua Komsel baru dibuat — Nomor WA: ${member.phone}.`,
      });
      if (result.grant.password) setSecret({ password: result.grant.password, name: member.name });
    } else if (result.grant) {
      setNotice({ kind: 'success', text: `${member.name} dinaikkan ke ${result.newRole}. Akun yang sudah ada kini punya akses Panel Admin.` });
    } else {
      setNotice({ kind: 'success', text: `${member.name} dinaikkan ke ${result.newRole}.` });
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
          <Button label={`Naikkan ke ${next}`} icon={ArrowUpCircle} variant="secondary" block onPress={() => handlePromote(selected)} />
        ) : null}
        {selected && selected.role === 'Kandidat Leader' ? (
          <Text variant="footnote" color={colors.textTertiary}>Sudah Kandidat Leader — perubahan ke Leader dilakukan Super Admin.</Text>
        ) : null}
      </MemberDetailSheet>
    </Stack>
  );
}

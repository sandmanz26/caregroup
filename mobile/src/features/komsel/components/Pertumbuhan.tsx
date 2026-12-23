import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { UserPlus } from 'lucide-react-native';
import { useAddInvitationMutation } from '@/application/me/mutations';
import { useMyInvitationsQuery, useMyJourneyQuery } from '@/application/me/queries';
import { useMetaQuery } from '@/application/meta/queries';
import { formatShortDate } from '@/domain/logic';
import { FaithfulJourneyCarousel } from '@/features/shared/FaithfulJourney';
import { Button, Divider, Notice, Stepper, Text, TextField, colors, space, KEYBOARD_BEHAVIOR } from '@/ui';
import { Panel } from './Panel';

export function Pertumbuhan() {
  const invitationsQuery = useMyInvitationsQuery();
  const journeyQuery = useMyJourneyQuery();
  const metaQuery = useMetaQuery();
  const createInvitation = useAddInvitationMutation();
  const [inviteName, setInviteName] = useState('');
  const [error, setError] = useState('');

  const myInvitations = useMemo(() => invitationsQuery.data ?? [], [invitationsQuery.data]);
  const steps = useMemo(
    () => (metaQuery.data?.roleProgressionStages ?? []).map((stage) => stage.label),
    [metaQuery.data],
  );
  const stageIndex = journeyQuery.data?.fruitful.stageIndex ?? 0;

  async function submit() {
    const name = inviteName.trim();
    if (!name || createInvitation.isPending) return;
    setError('');
    try {
      await createInvitation.mutateAsync(name);
      setInviteName('');
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Ajakan gagal disimpan.');
    }
  }

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={{ gap: space.xl }}>
      <View style={{ gap: space.sm }}>
        <Text variant="headline" accessibilityRole="header">Faithful Journey</Text>
        <FaithfulJourneyCarousel />
      </View>

      <Panel title="Ajak Orang Baru">
        <Text variant="callout" color={colors.textSecondary}>Catat setiap orang yang berhasil kamu ajak bergabung ke Care Group.</Text>
        <TextField value={inviteName} onChangeText={(v) => { setInviteName(v); setError(''); }} placeholder="Nama orang yang diajak" accessibilityLabel="Nama orang yang diajak"
          returnKeyType="done" onSubmitEditing={() => void submit()} />
        {error ? <Notice kind="error" text={error} /> : null}
        <Button label="Tambah" icon={UserPlus} block onPress={() => void submit()} disabled={!inviteName.trim() || createInvitation.isPending} loading={createInvitation.isPending} />
        {myInvitations.length > 0 ? (
          <View>
            {myInvitations.map((i, idx) => (
              <View key={i.id}>
                {idx > 0 ? <Divider /> : null}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 }}>
                  <Text variant="callout">{i.invitedName}</Text>
                  <Text variant="footnote" color={colors.textTertiary}>{formatShortDate(i.date)}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}
      </Panel>

      <Panel title="Peningkatan Peran">
        <Stepper steps={steps} current={stageIndex} />
        <Text variant="callout" color={colors.textSecondary}>
          Tahap saat ini: <Text variant="callout" weight="PlusJakartaSans_700Bold">{steps[stageIndex] ?? ''}</Text>
        </Text>
      </Panel>
    </KeyboardAvoidingView>
  );
}

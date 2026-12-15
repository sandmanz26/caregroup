import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { UserPlus } from 'lucide-react-native';
import { roleProgressionStages } from '@/domain/data/seed';
import { computeJourneyProgress, formatShortDate } from '@/domain/logic';
import type { User } from '@/domain/types';
import { FaithfulJourneyCarousel } from '@/features/shared/FaithfulJourney';
import { useApp } from '@/store';
import { Button, Divider, Stepper, Text, TextField, colors, space, KEYBOARD_BEHAVIOR } from '@/ui';
import { Panel } from './Panel';

export function Pertumbuhan({ user }: { user: User }) {
  const { invitations, addInvitation, careGroups, bibleReadingCheckins } = useApp();
  const [inviteName, setInviteName] = useState('');

  const myInvitations = useMemo(() => invitations.filter((i) => i.memberId === user.memberId), [invitations, user.memberId]);
  const stageIndex = useMemo(
    () => computeJourneyProgress({ careGroups, bibleReadingCheckins, invitations }, user).fruitful.stageIndex,
    [careGroups, bibleReadingCheckins, invitations, user],
  );
  const steps = useMemo(() => roleProgressionStages.map((s) => s.label), []);

  function submit() {
    const name = inviteName.trim();
    if (!name) return;
    addInvitation(name);
    setInviteName('');
  }

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={{ gap: space.xl }}>
      <View style={{ gap: space.sm }}>
        <Text variant="headline" accessibilityRole="header">Faithful Journey</Text>
        <FaithfulJourneyCarousel />
      </View>

      <Panel title="Ajak Orang Baru">
        <Text variant="callout" color={colors.textSecondary}>Catat setiap orang yang berhasil kamu ajak bergabung ke Care Group.</Text>
        <TextField value={inviteName} onChangeText={setInviteName} placeholder="Nama orang yang diajak" accessibilityLabel="Nama orang yang diajak"
          returnKeyType="done" onSubmitEditing={submit} />
        <Button label="Tambah" icon={UserPlus} block onPress={submit} disabled={!inviteName.trim()} />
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

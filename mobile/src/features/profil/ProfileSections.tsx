import { View } from 'react-native';
import { Check } from 'lucide-react-native';
import { growthMilestones, journeyStages, roleLabels } from '@/domain/data/seed';
import { formatBirthDate, formatShortDate, nextMilestoneEvent } from '@/domain/logic';
import type { CareGroup, Event, GrowthDates, OtherTraining, User } from '@/domain/types';
import { Card, List, ListRow, Section, Stepper, Text, colors, fonts, palette, space } from '@/ui';

export function FullInfoCard({ user, careGroup }: { user: User; careGroup: CareGroup | null }) {
  const member = careGroup?.members.find((m) => m.id === user.memberId);
  const rows: [string, string][] = [
    ['Nama Lengkap', user.name],
    ['Nomor WA', user.phone],
    ['Peran', roleLabels[user.role]],
    ['Care Group', careGroup?.name || '-'],
    ['Alamat', member?.address || '-'],
    ['Universitas', member?.university || '-'],
    ['Tanggal Lahir', member?.birthDate ? formatBirthDate(member.birthDate) : '-'],
  ];
  return (
    <Section title="Informasi Lengkap">
      <Card style={{ gap: space.md }}>
        <List>
          {rows.map(([label, value]) => (
            <View key={label} accessible accessibilityLabel={`${label}: ${value}`} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md, paddingVertical: space.md }}>
              <Text variant="callout" color={colors.textSecondary}>{label}</Text>
              <Text variant="callout" weight={fonts.bold} align="right" style={{ flex: 1 }}>{value}</Text>
            </View>
          ))}
        </List>
        <Text variant="footnote" color={colors.textTertiary}>
          Ubah nama, alamat, universitas, dan tanggal lahir lewat ikon pengaturan. Nomor WA & penempatan Care Group diubah lewat Leader → Admin.
        </Text>
      </Card>
    </Section>
  );
}

export function JourneyCard({ stageId }: { stageId: string }) {
  const index = journeyStages.findIndex((s) => s.id === stageId);
  if (index < 0) return null;
  return (
    <Section title="Perjalanan Pelayanan">
      <Card style={{ gap: space.md }}>
        <Stepper steps={journeyStages.map((s) => s.label)} current={index} />
        <Text variant="callout" color={colors.textSecondary}>
          Tahap saat ini: <Text variant="callout" weight={fonts.bold}>{journeyStages[index]?.label}</Text>
        </Text>
      </Card>
    </Section>
  );
}

function GrowthMark({ done }: { done: boolean }) {
  return done ? (
    <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: palette.green100, alignItems: 'center', justifyContent: 'center' }}>
      <Check size={13} color={palette.green600} strokeWidth={3} />
    </View>
  ) : (
    <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textDisabled }} />
  );
}

export function GrowthCard({ dates, events }: { dates: GrowthDates; events: readonly Event[] }) {
  return (
    <Section title="Shema Growth">
      <Card style={{ paddingVertical: space.xs }}>
        <List>
          {growthMilestones.map((m) => {
            const date = dates[m.id];
            const next = date ? undefined : nextMilestoneEvent(events, m.id);
            const status = date ? `Selesai ${formatShortDate(date)}` : next ? `Berikutnya ${formatShortDate(next.date)}` : 'Belum ada jadwal';
            return (
              <ListRow
                key={m.id}
                title={m.label}
                leading={<GrowthMark done={!!date} />}
                trailing={<Text variant="footnote" color={colors.textSecondary}>{status}</Text>}
              />
            );
          })}
        </List>
      </Card>
    </Section>
  );
}

export function TrainingCard({ trainings }: { trainings: readonly OtherTraining[] }) {
  if (trainings.length === 0) return null;
  return (
    <Section title="Training Gerejawi Lainnya">
      <Card style={{ paddingVertical: space.xs }}>
        <List>
          {trainings.map((t) => (
            <ListRow
              key={t.id}
              title={t.name}
              trailing={t.date ? <Text variant="footnote" color={colors.textSecondary}>{formatShortDate(t.date)}</Text> : undefined}
            />
          ))}
        </List>
      </Card>
    </Section>
  );
}

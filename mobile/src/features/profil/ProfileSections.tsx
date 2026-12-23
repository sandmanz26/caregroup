import { View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useMetaQuery } from '@/application/meta/queries';
import type { AuthenticatedUser } from '@/domain/entities/auth';
import { formatBirthDate, formatShortDate, nextMilestoneEvent } from '@/domain/logic';
import type { Event, GrowthDates, OtherTraining } from '@/domain/types';
import { Card, List, ListRow, Section, Stepper, Text, colors, fonts, palette, space } from '@/ui';

export function FullInfoCard({ user, careGroupName }: { user: AuthenticatedUser; careGroupName: string }) {
  const { data: meta } = useMetaQuery();
  const rows: [string, string][] = [
    ['Nama Lengkap', user.name],
    ['Nomor WA', user.phone],
    ['Peran', meta?.roleLabels[user.role] ?? '-'],
    ['Care Group', careGroupName || '-'],
    ['Alamat', user.address || '-'],
    ['Universitas', user.university || '-'],
    ['Tanggal Lahir', user.birthDate ? formatBirthDate(user.birthDate) : '-'],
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
  const { data: meta } = useMetaQuery();
  const stages = meta?.journeyStages ?? [];
  const index = stages.findIndex((s) => s.id === stageId);
  if (index < 0) return null;
  return (
    <Section title="Perjalanan Pelayanan">
      <Card style={{ gap: space.md }}>
        <Stepper steps={stages.map((s) => s.label)} current={index} />
        <Text variant="callout" color={colors.textSecondary}>
          Tahap saat ini: <Text variant="callout" weight={fonts.bold}>{stages[index]?.label}</Text>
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
  const { data: meta } = useMetaQuery();
  const milestones = meta?.growthMilestones ?? [];
  return (
    <Section title="Shema Growth">
      <Card style={{ paddingVertical: space.xs }}>
        <List>
          {milestones.map((m) => {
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

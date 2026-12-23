import { View } from 'react-native';
import { useSetApplicationReviewedMutation } from '@/application/service-application/queries';
import { Badge, Button, Card, colors, EmptyState, space, Text } from '@/ui';
import { formatLongDate } from '@/domain/logic';
import type { ServiceApplication } from '@/domain/types';
import { Stack } from './FormCard';

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2 }}>
      <Text variant="overline" color={colors.textTertiary}>{label}</Text>
      <Text variant="body" color={colors.textSecondary}>{value}</Text>
    </View>
  );
}

/** One service application with its reason/availability and the reviewed toggle. */
export function ApplicationCard({ application: a, showGroup }: { application: ServiceApplication; showGroup?: boolean }) {
  const setReviewed = useSetApplicationReviewedMutation();
  const meta = ['Mengajukan ' + a.roleName, showGroup ? a.careGroupName : null, formatLongDate(a.date)].filter(Boolean).join(' · ');
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{a.memberName}</Text>
          <Text variant="footnote" color={colors.textTertiary}>{meta}</Text>
        </View>
        <Badge label={a.reviewed ? 'Sudah ditinjau' : 'Baru'} tone={a.reviewed ? 'green' : 'blue'} />
      </View>
      <Field label="Alasan & Motivasi" value={a.reason} />
      <Field label="Kesibukan Saat Ini" value={a.availability} />
      <Button
        label={a.reviewed ? 'Tandai belum ditinjau' : 'Tandai sudah ditinjau'}
        variant="secondary"
        block
        loading={setReviewed.isPending}
        onPress={() => setReviewed.mutate({ id: a.id, reviewed: !a.reviewed })}
      />
    </Card>
  );
}

export function ApplicationList({ applications, showGroup, emptyBody }: { applications: ServiceApplication[]; showGroup?: boolean; emptyBody: string }) {
  if (applications.length === 0) return <EmptyState title="Belum ada pengajuan" body={emptyBody} />;
  return (
    <Stack gap={space.md}>
      {applications.map((a) => <ApplicationCard key={a.id} application={a} showGroup={showGroup} />)}
    </Stack>
  );
}

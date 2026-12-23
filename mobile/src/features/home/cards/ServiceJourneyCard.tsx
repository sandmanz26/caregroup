import { memo, useMemo } from 'react';
import { useMetaQuery } from '@/application/meta/queries';
import type { User } from '@/domain/types';
import { Card, Stepper, Text, colors, fonts, space } from '@/ui';
import { CardTitle } from '../parts';

export const ServiceJourneyCard = memo(function ServiceJourneyCard({ user, showCurrent }: { user: User; showCurrent?: boolean }) {
  const { data: meta } = useMetaQuery();
  const journeyStages = useMemo(() => meta?.journeyStages ?? [], [meta?.journeyStages]);
  const steps = useMemo(() => journeyStages.map((s) => s.label), [journeyStages]);
  const current = Math.max(0, journeyStages.findIndex((s) => s.id === user.journeyStageId));
  return (
    <Card>
      <CardTitle title="Perjalanan Pelayananmu" />
      <Stepper steps={steps} current={current} />
      {showCurrent ? (
        <Text variant="callout" color={colors.textSecondary} style={{ marginTop: space.md }}>
          Tahap saat ini: <Text variant="callout" weight={fonts.bold}>{journeyStages[current]?.label}</Text>
        </Text>
      ) : null}
    </Card>
  );
});

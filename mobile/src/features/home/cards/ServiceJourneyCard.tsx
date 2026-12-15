import { memo, useMemo } from 'react';
import { journeyStages } from '@/domain/data/seed';
import type { User } from '@/domain/types';
import { Card, Stepper, Text, colors, fonts, space } from '@/ui';
import { CardTitle } from '../parts';

export const ServiceJourneyCard = memo(function ServiceJourneyCard({ user, showCurrent }: { user: User; showCurrent?: boolean }) {
  const steps = useMemo(() => journeyStages.map((s) => s.label), []);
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

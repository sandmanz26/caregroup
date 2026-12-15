import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { Badge, Card, colors, fonts, IconTile, space, Text } from '@/ui';
import type { Tier, TierCoverage } from '@/domain/types';

interface TierCoverageCardProps {
  icon: LucideIcon;
  title: string;
  coverage: TierCoverage;
  tiers: readonly Tier[];
  totalMembers: number;
  scopeNote?: string;
}

/** How many members reached at least one tier of a journey, plus a per-tier breakdown. */
export function TierCoverageCard({ icon, title, coverage, tiers, totalMembers, scopeNote }: TierCoverageCardProps) {
  const withMembers = tiers.filter((t) => (coverage.counts[t.id] ?? 0) > 0);
  return (
    <Card style={{ gap: space.md }}>
      <Text variant="headline" accessibilityRole="header">{title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <IconTile icon={icon} tone="blue" size={38} round solid={false} />
        <Text variant="callout" color={colors.textSecondary} style={{ flex: 1 }}>
          <Text variant="callout" weight={fonts.bold}>{coverage.atLeastOne}</Text>
          {` dari ${coverage.eligible} anggota`}
          {coverage.eligible < totalMembers ? ` (dari ${totalMembers} total)` : ''}
          {' sudah mencapai minimal satu tingkat.'}
        </Text>
      </View>
      {withMembers.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {withMembers.map((t) => <Badge key={t.id} label={`${t.label}: ${coverage.counts[t.id]}`} tone="ink" />)}
        </View>
      ) : null}
      {scopeNote ? <Text variant="footnote" color={colors.textTertiary}>{scopeNote}</Text> : null}
    </Card>
  );
}

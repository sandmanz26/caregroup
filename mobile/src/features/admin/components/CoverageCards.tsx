import { BookMarked, TrendingUp, UserPlus } from 'lucide-react-native';
import { useMetaQuery } from '@/application/meta/queries';
import type { StatistikSummary } from '@/domain/types';
import { TierCoverageCard } from './TierCoverageCard';

/** The three journey coverage cards (Bertumbuh / Beranting / Berakar); `combined` adds the Coach's "— Gabungan" suffix. */
export function CoverageCards({ summary, combined }: { summary: StatistikSummary; combined?: boolean }) {
  const { data: meta } = useMetaQuery();
  if (!meta) return null;
  const suffix = combined ? ' — Gabungan' : '';
  const total = summary.totalMembers;
  return (
    <>
      <TierCoverageCard icon={TrendingUp} title={`Bertumbuh (Kehadiran CG)${suffix}`} coverage={summary.bertumbuh} tiers={meta.cgGrowthTiers} totalMembers={total} />
      <TierCoverageCard icon={UserPlus} title={`Beranting (Mengajak Orang Baru)${suffix}`} coverage={summary.beranting} tiers={meta.invitationTiers} totalMembers={total} />
      <TierCoverageCard
        icon={BookMarked}
        title={`Berakar (Baca Alkitab Harian)${suffix}`}
        coverage={summary.berakar}
        tiers={meta.readingTiers}
        totalMembers={total}
        scopeNote={`Hanya menghitung anggota yang sudah punya akun login (${summary.membersWithAccount} dari ${total} anggota) — Baca Alkitab bersifat pribadi lewat akun masing-masing.`}
      />
    </>
  );
}

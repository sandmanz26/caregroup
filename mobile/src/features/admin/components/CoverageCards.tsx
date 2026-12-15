import { BookMarked, TrendingUp, UserPlus } from 'lucide-react-native';
import { cgGrowthTiers, invitationTiers, readingTiers } from '@/domain/data/seed';
import type { StatistikSummary } from '@/domain/logic';
import { TierCoverageCard } from './TierCoverageCard';

/** The three journey coverage cards (Bertumbuh / Beranting / Berakar); `combined` adds the Coach's "— Gabungan" suffix. */
export function CoverageCards({ summary, combined }: { summary: StatistikSummary; combined?: boolean }) {
  const suffix = combined ? ' — Gabungan' : '';
  const total = summary.totalMembers;
  return (
    <>
      <TierCoverageCard icon={TrendingUp} title={`Bertumbuh (Kehadiran CG)${suffix}`} coverage={summary.bertumbuh} tiers={cgGrowthTiers} totalMembers={total} />
      <TierCoverageCard icon={UserPlus} title={`Beranting (Mengajak Orang Baru)${suffix}`} coverage={summary.beranting} tiers={invitationTiers} totalMembers={total} />
      <TierCoverageCard
        icon={BookMarked}
        title={`Berakar (Baca Alkitab Harian)${suffix}`}
        coverage={summary.berakar}
        tiers={readingTiers}
        totalMembers={total}
        scopeNote={`Hanya menghitung anggota yang sudah punya akun login (${summary.membersWithAccount} dari ${total} anggota) — Baca Alkitab bersifat pribadi lewat akun masing-masing.`}
      />
    </>
  );
}

import { useMemo } from 'react';
import { useAuthStore } from '@/application/auth/authStore';
import { useCareGroupDetailQuery } from '@/application/care-group/queries';
import { useServiceApplicationsQuery } from '@/application/service-application/queries';
import { EmptyState, Screen } from '@/ui';
import { PanelShell } from '../components/PanelShell';
import { useTabParam } from '../hooks/useTabParam';
import { JadwalKhususTab } from './JadwalKhususTab';
import { JadwalKomselTab } from './JadwalKomselTab';
import { KehadiranTab } from './KehadiranTab';
import { PengajuanTab } from './PengajuanTab';
import { PesertaTab } from './PesertaTab';
import { PresensiTab } from './PresensiTab';
import { ProfilTab } from './ProfilTab';
import { StatistikTab } from './StatistikTab';

type LeaderTab = 'peserta' | 'kehadiran' | 'profil' | 'statistik' | 'pengajuan' | 'presensi' | 'jadwal' | 'khusus';

const TABS: { value: LeaderTab; label: string }[] = [
  { value: 'peserta', label: 'Peserta Komsel' },
  { value: 'kehadiran', label: 'Kehadiran' },
  { value: 'profil', label: 'Profil CG' },
  { value: 'statistik', label: 'Statistik' },
  { value: 'pengajuan', label: 'Pengajuan Pelayanan' },
  { value: 'presensi', label: 'Presensi Pelayanan' },
  { value: 'jadwal', label: 'Jadwal Komsel' },
  { value: 'khusus', label: 'Jadwal Khusus' },
];
const TAB_IDS = TABS.map((t) => t.value);

/** Ketua Komsel panel — manages the signed-in leader's own Care Group. */
export function LeaderPanel() {
  const user = useAuthStore((state) => state.user);
  const detailQuery = useCareGroupDetailQuery(user?.careGroupId);
  const applicationsQuery = useServiceApplicationsQuery();
  const [tab, setTab] = useTabParam<LeaderTab>(TAB_IDS, 'peserta');

  const myCareGroup = detailQuery.data ?? null;
  const pendingCount = useMemo(
    () => (applicationsQuery.data ?? []).filter((a) => a.careGroupId === myCareGroup?.id && !a.reviewed).length,
    [applicationsQuery.data, myCareGroup?.id],
  );

  if (!user?.careGroupId) {
    return (
      <Screen overline="Ketua Komsel" title="Panel Komsel">
        <EmptyState title="Belum terhubung ke Care Group" body="Hubungi Super Admin untuk ditetapkan sebagai ketua komsel." />
      </Screen>
    );
  }

  if (detailQuery.isLoading) {
    return (
      <Screen overline="Ketua Komsel" title="Panel Komsel">
        <EmptyState title="Memuat Panel Komsel" body="Sedang mengambil data Care Group." />
      </Screen>
    );
  }

  if (detailQuery.isError || !myCareGroup) {
    return (
      <Screen overline="Ketua Komsel" title="Panel Komsel">
        <EmptyState title="Gagal memuat Care Group" body="Coba lagi beberapa saat lagi." />
      </Screen>
    );
  }

  return (
    <PanelShell overline="Ketua Komsel" title={myCareGroup.name} tabs={TABS} tab={tab} onTabChange={setTab} counts={{ pengajuan: pendingCount }}>
      {tab === 'peserta' && <PesertaTab group={myCareGroup} />}
      {tab === 'kehadiran' && <KehadiranTab group={myCareGroup} />}
      {tab === 'profil' && <ProfilTab group={myCareGroup} />}
      {tab === 'statistik' && <StatistikTab group={myCareGroup} />}
      {tab === 'pengajuan' && <PengajuanTab group={myCareGroup} />}
      {tab === 'presensi' && <PresensiTab group={myCareGroup} />}
      {tab === 'jadwal' && <JadwalKomselTab group={myCareGroup} />}
      {tab === 'khusus' && <JadwalKhususTab />}
    </PanelShell>
  );
}

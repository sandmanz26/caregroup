import { useMemo } from 'react';
import { useServiceApplicationsQuery } from '@/application/service-application/queries';
import { useTransfersQuery } from '@/application/transfer/queries';
import { usePendingRegistrationsQuery } from '@/application/user/queries';
import { PanelHeader, PanelShell } from '../components/PanelShell';
import { useTabParam } from '../hooks/useTabParam';
import { CoachingTab } from './CoachingTab';
import { DataUserTab } from './DataUserTab';
import { EventTab } from './EventTab';
import { KomselTab } from './KomselTab';
import { MateriTab } from './MateriTab';
import { PengajuanTab } from './PengajuanTab';
import { PesertaTab } from './PesertaTab';
import { RekapTab } from './RekapTab';

type SuperTab = 'renungan' | 'komsel' | 'peserta' | 'user' | 'pengajuan' | 'rekap' | 'event' | 'coaching';

// 'renungan' keeps its route id (deep links / notifications) but is shown as "Materi CG".
const TABS: { value: SuperTab; label: string }[] = [
  { value: 'renungan', label: 'Materi CG' },
  { value: 'komsel', label: 'Komsel' },
  { value: 'peserta', label: 'Peserta' },
  { value: 'user', label: 'Data User' },
  { value: 'pengajuan', label: 'Pengajuan Pelayanan' },
  { value: 'rekap', label: 'Rekap Pelayanan' },
  { value: 'event', label: 'Event' },
  { value: 'coaching', label: 'Jadwal Coaching' },
];
const TAB_IDS = TABS.map((t) => t.value);

export function SuperPanel() {
  const { data: serviceApplications = [] } = useServiceApplicationsQuery();
  const { data: transferRequests = [] } = useTransfersQuery();
  const { data: pendingRegistrations = [] } = usePendingRegistrationsQuery();
  const [tab, setTab] = useTabParam<SuperTab>(TAB_IDS, 'renungan');
  const counts = useMemo(
    () => ({
      pengajuan: serviceApplications.filter((a) => !a.reviewed).length,
      peserta: transferRequests.filter((r) => r.status === 'menunggu').length,
      user: pendingRegistrations.length,
    }),
    [serviceApplications, transferRequests, pendingRegistrations],
  );

  const header = { overline: 'Super Admin', title: 'Panel Admin', tabs: TABS, tab, onTabChange: setTab, counts };

  // Peserta is a long member list per Care Group: it renders its own SectionList (it can't live inside Screen's ScrollView).
  if (tab === 'peserta') return <PesertaTab header={<PanelHeader {...header} />} />;

  return (
    <PanelShell {...header}>
      {tab === 'renungan' && <MateriTab />}
      {tab === 'komsel' && <KomselTab />}
      {tab === 'user' && <DataUserTab />}
      {tab === 'pengajuan' && <PengajuanTab />}
      {tab === 'rekap' && <RekapTab />}
      {tab === 'event' && <EventTab title="Tambah Event" />}
      {tab === 'coaching' && <CoachingTab />}
    </PanelShell>
  );
}

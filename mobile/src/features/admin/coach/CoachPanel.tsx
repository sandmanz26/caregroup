import { useCareGroupDetailsQuery } from '@/application/care-group/queries';
import { PanelShell } from '../components/PanelShell';
import { useTabParam } from '../hooks/useTabParam';
import { CgBinaanTab } from './CgBinaanTab';
import { JadwalPembinaanTab } from './JadwalPembinaanTab';
import { StatistikTab } from './StatistikTab';

type CoachTab = 'cg' | 'jadwal' | 'statistik';

const TABS: { value: CoachTab; label: string }[] = [
  { value: 'cg', label: 'CG Binaan' },
  { value: 'jadwal', label: 'Jadwal Pembinaan' },
  { value: 'statistik', label: 'Statistik' },
];
const TAB_IDS = TABS.map((t) => t.value);

export function CoachPanel() {
  const { data: myCoachedGroups = [], isLoading } = useCareGroupDetailsQuery();
  const [tab, setTab] = useTabParam<CoachTab>(TAB_IDS, 'cg');
  const subtitle = isLoading
    ? 'Memuat Care Group binaan...'
    : myCoachedGroups.length === 0
      ? 'Belum ada Care Group yang ditugaskan padamu.'
      : `Membina ${myCoachedGroups.length} Care Group.`;

  return (
    <PanelShell overline="Coach" title="Panel Pembinaan" subtitle={subtitle} tabs={TABS} tab={tab} onTabChange={setTab}>
      {tab === 'cg' && <CgBinaanTab groups={myCoachedGroups} />}
      {tab === 'jadwal' && <JadwalPembinaanTab />}
      {tab === 'statistik' && <StatistikTab groups={myCoachedGroups} />}
    </PanelShell>
  );
}

import { useMemo } from 'react';
import { useApp } from '@/store';
import { ApplicationList } from '../components/ApplicationCard';

export function PengajuanTab() {
  const { serviceApplications } = useApp();
  const applications = useMemo(() => [...serviceApplications].sort((a, b) => b.date.localeCompare(a.date)), [serviceApplications]);
  return <ApplicationList applications={applications} showGroup emptyBody="Pengajuan pelayanan dari seluruh Care Group akan muncul di sini." />;
}

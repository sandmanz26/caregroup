import { useMemo } from 'react';
import { useServiceApplicationsQuery } from '@/application/service-application/queries';
import { ApplicationList } from '../components/ApplicationCard';

export function PengajuanTab() {
  const { data: serviceApplications = [] } = useServiceApplicationsQuery();
  const applications = useMemo(() => [...serviceApplications].sort((a, b) => b.date.localeCompare(a.date)), [serviceApplications]);
  return <ApplicationList applications={applications} showGroup emptyBody="Pengajuan pelayanan dari seluruh Care Group akan muncul di sini." />;
}

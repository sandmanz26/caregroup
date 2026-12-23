import { useMemo } from 'react';
import { useServiceApplicationsQuery } from '@/application/service-application/queries';
import type { CareGroup } from '@/domain/types';
import { ApplicationList } from '../components/ApplicationCard';

export function PengajuanTab({ group }: { group: CareGroup }) {
  const { data: serviceApplications = [] } = useServiceApplicationsQuery();
  const applications = useMemo(
    () => serviceApplications.filter((a) => a.careGroupId === group.id).sort((a, b) => b.date.localeCompare(a.date)),
    [serviceApplications, group.id],
  );
  return <ApplicationList applications={applications} emptyBody="Pengajuan pelayanan dari anggota komsel akan muncul di sini." />;
}

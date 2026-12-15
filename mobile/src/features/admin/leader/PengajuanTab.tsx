import { useMemo } from 'react';
import type { CareGroup } from '@/domain/types';
import { useApp } from '@/store';
import { ApplicationList } from '../components/ApplicationCard';

export function PengajuanTab({ group }: { group: CareGroup }) {
  const { serviceApplications } = useApp();
  const applications = useMemo(
    () => serviceApplications.filter((a) => a.careGroupId === group.id).sort((a, b) => b.date.localeCompare(a.date)),
    [serviceApplications, group.id],
  );
  return <ApplicationList applications={applications} emptyBody="Pengajuan pelayanan dari anggota komsel akan muncul di sini." />;
}

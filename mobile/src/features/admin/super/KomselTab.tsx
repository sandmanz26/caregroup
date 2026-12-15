import { useMemo } from 'react';
import { space } from '@/ui';
import { useApp } from '@/store';
import { Stack } from '../components/FormCard';
import { CareGroupCard } from './CareGroupCard';
import { NewCareGroupForm } from './NewCareGroupForm';

export function KomselTab() {
  const { careGroups, allUsers } = useApp();
  const coaches = useMemo(() => allUsers.filter((u) => u.role === 'coach'), [allUsers]);
  return (
    <Stack>
      <Stack gap={space.md}>
        {careGroups.map((g) => <CareGroupCard key={g.id} group={g} coaches={coaches} />)}
      </Stack>
      <NewCareGroupForm />
    </Stack>
  );
}

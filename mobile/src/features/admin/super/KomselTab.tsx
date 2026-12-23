import { useMemo } from 'react';
import { useCareGroupDetailsQuery } from '@/application/care-group/queries';
import { useUsersQuery } from '@/application/user/queries';
import { space } from '@/ui';
import { Stack } from '../components/FormCard';
import { CareGroupCard } from './CareGroupCard';
import { NewCareGroupForm } from './NewCareGroupForm';

export function KomselTab() {
  const { data: careGroups = [] } = useCareGroupDetailsQuery();
  const { data: users = [] } = useUsersQuery('coach');
  const coaches = useMemo(() => users.filter((u) => u.role === 'coach'), [users]);
  return (
    <Stack>
      <Stack gap={space.md}>
        {careGroups.map((g) => <CareGroupCard key={g.id} group={g} coaches={coaches} />)}
      </Stack>
      <NewCareGroupForm />
    </Stack>
  );
}

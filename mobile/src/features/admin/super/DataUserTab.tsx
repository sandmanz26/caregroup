import { useCareGroupDetailsQuery } from '@/application/care-group/queries';
import { useUsersQuery } from '@/application/user/queries';
import { Stack } from '../components/FormCard';
import { CreateUserForm } from './CreateUserForm';
import { PendingRegistrationsCard } from './PendingRegistrationsCard';
import { UserList } from './UserList';

export function DataUserTab() {
  const { data: users = [] } = useUsersQuery();
  const { data: careGroups = [] } = useCareGroupDetailsQuery();
  return (
    <Stack>
      <PendingRegistrationsCard careGroups={careGroups} />
      <CreateUserForm careGroups={careGroups} />
      <UserList users={users} careGroups={careGroups} />
    </Stack>
  );
}

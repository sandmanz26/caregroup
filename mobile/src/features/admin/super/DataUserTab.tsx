import { useApp } from '@/store';
import { Stack } from '../components/FormCard';
import { CreateUserForm } from './CreateUserForm';
import { PendingRegistrationsCard } from './PendingRegistrationsCard';
import { UserList } from './UserList';

export function DataUserTab() {
  const { allUsers, careGroups } = useApp();
  return (
    <Stack>
      <PendingRegistrationsCard careGroups={careGroups} />
      <CreateUserForm careGroups={careGroups} />
      <UserList users={allUsers} careGroups={careGroups} />
    </Stack>
  );
}

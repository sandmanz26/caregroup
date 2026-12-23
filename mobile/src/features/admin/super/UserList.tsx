import { useMetaQuery } from '@/application/meta/queries';
import type { ManagedUser } from '@/domain/entities/user';
import type { CareGroup } from '@/domain/types';
import { Badge, Card, List, ListRow, Section } from '@/ui';
import { accountRoleTone } from '../lib/labels';

export function UserList({ users, careGroups }: { users: ManagedUser[]; careGroups: CareGroup[] }) {
  const { data: meta } = useMetaQuery();
  return (
    <Section title={`${users.length} User Terdaftar`}>
      <Card>
        <List>
          {users.map((u) => {
            const cg = careGroups.find((g) => g.id === u.careGroupId);
            return (
              <ListRow
                key={u.id}
                title={u.name}
                subtitle={`${u.phone}${cg ? ` · ${cg.name}` : ''}`}
                trailing={<Badge label={meta?.roleLabels[u.role] ?? u.role} tone={accountRoleTone(u.role)} />}
              />
            );
          })}
        </List>
      </Card>
    </Section>
  );
}

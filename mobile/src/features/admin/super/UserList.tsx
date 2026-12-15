import { Badge, Card, List, ListRow, Section } from '@/ui';
import { roleLabels } from '@/domain/data/seed';
import type { Account, CareGroup } from '@/domain/types';
import { accountRoleTone } from '../lib/labels';

export function UserList({ users, careGroups }: { users: Account[]; careGroups: CareGroup[] }) {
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
                trailing={<Badge label={roleLabels[u.role]} tone={accountRoleTone(u.role)} />}
              />
            );
          })}
        </List>
      </Card>
    </Section>
  );
}

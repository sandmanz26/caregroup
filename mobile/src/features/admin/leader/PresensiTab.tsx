import { useMemo } from 'react';
import { View } from 'react-native';
import { usePelayananCheckinsQuery } from '@/application/pelayanan/queries';
import { Badge, Card, colors, EmptyState, space, Text } from '@/ui';
import { formatLongDate } from '@/domain/logic';
import type { CareGroup } from '@/domain/types';
import { Stack } from '../components/FormCard';

export function PresensiTab({ group }: { group: CareGroup }) {
  const { data: pelayananCheckins = [], isLoading } = usePelayananCheckinsQuery();
  const checkins = useMemo(
    () => pelayananCheckins.filter((c) => c.careGroupId === group.id).sort((a, b) => b.date.localeCompare(a.date)),
    [pelayananCheckins, group.id],
  );
  if (isLoading) {
    return <EmptyState title="Memuat presensi" body="Sedang mengambil presensi pelayanan." />;
  }
  if (checkins.length === 0) {
    return <EmptyState title="Belum ada presensi" body="Presensi pelayanan mandiri dari anggota komsel akan muncul di sini." />;
  }
  return (
    <Stack gap={space.md}>
      {checkins.map((c) => (
        <Card key={c.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{c.memberName}</Text>
              <Text variant="footnote" color={colors.textTertiary}>
                {c.roleName} · {formatLongDate(c.date)}{c.note ? ` · ${c.note}` : ''}
              </Text>
            </View>
            <Badge label="Hadir" tone="green" />
          </View>
        </Card>
      ))}
    </Stack>
  );
}

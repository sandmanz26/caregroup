import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { usePelayananRecapQuery } from '@/application/pelayanan/queries';
import { Card, colors, EmptyState, List, SelectField, space, Text, type Option } from '@/ui';
import { Stack } from '../components/FormCard';
import { StatTile } from '../components/StatTile';
import { RekapRoleRow } from './RekapRoleRow';

/** Rekapitulasi pelayanan: who serves in each bidang and how many distinct people. */
export function RekapTab() {
  const { data: recap = [], isLoading, isError } = usePelayananRecapQuery();
  const [filter, setFilter] = useState('');
  const rows = useMemo(() => (filter ? recap.filter((r) => r.roleName === filter) : recap), [recap, filter]);
  const servingPeople = useMemo(
    () => new Set(recap.flatMap((r) => r.members.map((m) => m.memberId ?? m.name))).size,
    [recap],
  );
  const maxCount = useMemo(() => Math.max(1, ...recap.map((r) => r.memberCount)), [recap]);
  const filterOptions = useMemo<Option[]>(
    () => [{ value: '', label: 'Semua bidang' }, ...recap.map((r) => ({ value: r.roleName, label: r.roleName }))],
    [recap],
  );

  if (isLoading) {
    return <EmptyState title="Memuat rekap" body="Sedang mengambil rekap pelayanan." />;
  }
  if (isError) {
    return <EmptyState title="Gagal memuat rekap" body="Coba lagi beberapa saat lagi." />;
  }
  if (recap.length === 0) {
    return <EmptyState title="Belum ada presensi pelayanan" body="Rekap muncul setelah member mengisi Presensi Pelayanan." />;
  }

  return (
    <Stack>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Card style={{ flex: 1 }}><StatTile value={servingPeople} label="Member yang melayani" /></Card>
        <Card style={{ flex: 1 }}><StatTile value={recap.length} label="Bidang pelayanan aktif" /></Card>
      </View>

      <Card style={{ gap: space.md }}>
        <Text variant="headline" accessibilityRole="header">Per Bidang</Text>
        <SelectField label="Bidang" value={filter} onChange={setFilter} options={filterOptions} sheetTitle="Filter bidang" />
        <Text variant="footnote" color={colors.textTertiary}>
          Jumlah anggota = orang yang berbeda yang pernah mencatat presensi di bidang itu. Ketuk bidang untuk melihat namanya.
        </Text>
        <List>
          {rows.map((r) => <RekapRoleRow key={r.roleName} role={r} maxCount={maxCount} />)}
        </List>
      </Card>
    </Stack>
  );
}

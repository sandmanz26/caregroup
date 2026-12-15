import type { CareGroup } from '@/domain/types';
import { AttendanceSection } from '@/features/shared/attendance';
import { Stack } from '../components/FormCard';

export function KehadiranTab({ group }: { group: CareGroup }) {
  return (
    <Stack>
      <AttendanceSection group={group} canEdit emptyBody="Buat jadwal komsel dulu di tab Jadwal Komsel." />
    </Stack>
  );
}

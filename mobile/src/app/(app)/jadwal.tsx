import { ROUTE_ROLES } from '@/domain/logic';
import JadwalScreen from '@/features/jadwal/JadwalScreen';
import { RequireRole } from '@/features/shared/RequireRole';

export default function JadwalRoute() {
  return (
    <RequireRole roles={ROUTE_ROLES.jadwal}>
      <JadwalScreen />
    </RequireRole>
  );
}

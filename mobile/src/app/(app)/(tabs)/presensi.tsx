import { ROUTE_ROLES } from '@/domain/logic';
import PresensiScreen from '@/features/presensi/PresensiScreen';
import { RequireRole } from '@/features/shared/RequireRole';

/** Members' Presensi tab. Everyone else is sent to the stack variant. */
export default function PresensiTabRoute() {
  return (
    <RequireRole roles={ROUTE_ROLES.presensiTab} redirectTo="/presensi-pelayanan">
      <PresensiScreen inStack={false} />
    </RequireRole>
  );
}

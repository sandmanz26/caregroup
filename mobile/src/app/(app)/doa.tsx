import { ROUTE_ROLES } from '@/domain/logic';
import DoaScreen from '@/features/doa/DoaScreen';
import { RequireRole } from '@/features/shared/RequireRole';

export default function DoaRoute() {
  return (
    <RequireRole roles={ROUTE_ROLES.doa}>
      <DoaScreen />
    </RequireRole>
  );
}

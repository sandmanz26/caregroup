import { ROUTE_ROLES } from '@/domain/logic';
import AdminScreen from '@/features/admin/AdminScreen';
import { RequireRole } from '@/features/shared/RequireRole';

export default function AdminRoute() {
  return (
    <RequireRole roles={ROUTE_ROLES.admin}>
      <AdminScreen />
    </RequireRole>
  );
}

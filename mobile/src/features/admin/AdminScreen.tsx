import { KeyboardAvoidingView } from 'react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { EmptyState, Screen, KEYBOARD_BEHAVIOR } from '@/ui';
import { CoachPanel } from './coach/CoachPanel';
import { LeaderPanel } from './leader/LeaderPanel';
import { SuperPanel } from './super/SuperPanel';

function Panel() {
  const user = useAuthStore((state) => state.user);
  switch (user?.role) {
    case 'admin':
      return <LeaderPanel />;
    case 'super_admin':
      return <SuperPanel />;
    case 'coach':
      return <CoachPanel />;
    default:
      // 'jemaat' never gets this tab; guard anyway for deep links.
      return (
        <Screen title="Panel Admin">
          <EmptyState title="Tidak ada akses" body="Halaman ini hanya untuk Ketua Komsel, Coach, dan Super Admin." />
        </Screen>
      );
  }
}

/** The /admin tab: renders the panel for the signed-in role. */
export default function AdminScreen() {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={KEYBOARD_BEHAVIOR}>
      <Panel />
    </KeyboardAvoidingView>
  );
}

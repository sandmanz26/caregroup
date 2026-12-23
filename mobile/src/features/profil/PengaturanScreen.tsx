import { CloudOff, ShieldCheck } from 'lucide-react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useSyncStore } from '@/application/sync/syncStore';
import { useUiStore } from '@/application/ui/uiStore';
import { useOnline } from '@/platform/network';
import { Card, IconTile, ListRow, Section, Segmented, Text, colors, space } from '@/ui';
import { FormScroll } from './FormScroll';
import { PasswordForm, ProfileForm } from './PengaturanForms';

const FONT_OPTIONS = [
  { label: 'Kecil', value: 0.9 },
  { label: 'Normal', value: 1 },
  { label: 'Besar', value: 1.15 },
  { label: 'Sangat besar', value: 1.3 },
];

function FontSizeCard() {
  const fontScale = useUiStore((state) => state.fontScale);
  const setFontScale = useUiStore((state) => state.setFontScale);
  return (
    <Section title="Ukuran Font">
      <Card style={{ gap: space.md }}>
        <Segmented items={FONT_OPTIONS} value={fontScale} onChange={(value) => void setFontScale(value)} />
        <Text variant="scripture" accessibilityLabel="Pratinjau ukuran font: Lukas 16:10">
          “Siapa setia dalam perkara-perkara kecil, ia setia juga dalam perkara-perkara besar.” — Lukas 16:10
        </Text>
        <Text variant="footnote" color={colors.textTertiary}>Berlaku di seluruh halaman dan tersimpan di perangkat ini.</Text>
      </Card>
    </Section>
  );
}

function SyncCard() {
  const { status, pendingCount, storageMode, lastSyncedAt } = useSyncStore();
  const online = useOnline();
  const pendingSyncCount = pendingCount;
  const title =
    pendingSyncCount > 0
      ? `${pendingSyncCount} perubahan menunggu sinkronisasi`
      : status === 'syncing'
        ? 'Menyinkronkan data...'
        : status === 'error'
          ? 'Sinkronisasi gagal — coba lagi nanti'
          : status === 'offline'
            ? 'Offline — data tersimpan di perangkat'
            : lastSyncedAt
              ? 'Semua data sudah tersinkron'
              : 'Belum sinkron dengan server';
  const subtitle = online
    ? lastSyncedAt
      ? 'Terhubung ke internet · tersinkron dengan server'
      : 'Terhubung ke internet'
    : 'Offline — perubahan disimpan di perangkat';
  return (
    <Section title="Penyimpanan & Sinkronisasi">
      <Card style={{ paddingVertical: space.xs }}>
        <ListRow
          title={title}
          subtitle={subtitle}
          leading={<IconTile icon={CloudOff} tone={pendingSyncCount > 0 || status === 'error' ? 'orange' : 'green'} size={40} solid={false} />}
        />
        <ListRow
          title={storageMode === 'encrypted' ? 'Data terenkripsi di perangkat' : 'Penyimpanan aman tidak tersedia'}
          subtitle={storageMode === 'encrypted' ? 'Disimpan dengan enkripsi; kuncinya ada di Keychain / Keystore.' : 'Data hanya disimpan sementara dan hilang saat aplikasi ditutup.'}
          leading={<IconTile icon={ShieldCheck} tone={storageMode === 'encrypted' ? 'green' : 'red'} size={40} solid={false} />}
        />
      </Card>
    </Section>
  );
}

export default function PengaturanScreen() {
  const user = useAuthStore((state) => state.user);
  if (!user) return null;

  return (
    <FormScroll>
      <ProfileForm key={user.id} user={user} />
      <PasswordForm />
      <FontSizeCard />
      <SyncCard />
    </FormScroll>
  );
}

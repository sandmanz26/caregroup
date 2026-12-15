import { useState } from 'react';
import { View } from 'react-native';
import { CloudOff, RotateCcw, ShieldCheck } from 'lucide-react-native';
import { useOnline } from '@/platform/network';
import { useApp } from '@/store';
import { Button, Card, IconTile, ListRow, Section, Segmented, Sheet, Text, colors, space } from '@/ui';
import { FormScroll } from './FormScroll';
import { PasswordForm, ProfileForm } from './PengaturanForms';

const FONT_OPTIONS = [
  { label: 'Kecil', value: 0.9 },
  { label: 'Normal', value: 1 },
  { label: 'Besar', value: 1.15 },
  { label: 'Sangat besar', value: 1.3 },
];

function FontSizeCard() {
  const { fontScale, setFontScale } = useApp();
  return (
    <Section title="Ukuran Font">
      <Card style={{ gap: space.md }}>
        <Segmented items={FONT_OPTIONS} value={fontScale} onChange={setFontScale} />
        <Text variant="scripture" accessibilityLabel="Pratinjau ukuran font: Lukas 16:10">
          “Siapa setia dalam perkara-perkara kecil, ia setia juga dalam perkara-perkara besar.” — Lukas 16:10
        </Text>
        <Text variant="footnote" color={colors.textTertiary}>Berlaku di seluruh halaman dan tersimpan di perangkat ini.</Text>
      </Card>
    </Section>
  );
}

function ResetDemoSheet({ visible, onClose, onConfirm }: { visible: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Reset data demo?"
      footer={
        <View style={{ gap: space.sm }}>
          <Button label="Reset data demo" variant="danger" block onPress={onConfirm} />
          <Button label="Batal" variant="secondary" block onPress={onClose} />
        </View>
      }
    >
      <Text variant="callout" color={colors.textSecondary}>
        Semua perubahan yang kamu buat di perangkat ini (presensi, pendaftaran, profil, kata sandi) dikembalikan ke data awal. Tindakan ini tidak bisa dibatalkan.
      </Text>
    </Sheet>
  );
}

function SyncCard() {
  const { pendingSyncCount, storageMode } = useApp();
  const online = useOnline();
  return (
    <Section title="Penyimpanan & Sinkronisasi">
      <Card style={{ paddingVertical: space.xs }}>
        <ListRow
          title={pendingSyncCount > 0 ? `${pendingSyncCount} perubahan menunggu sinkronisasi` : 'Semua perubahan sudah tersinkron'}
          subtitle={online ? 'Terhubung ke internet' : 'Offline — perubahan disimpan di perangkat'}
          leading={<IconTile icon={CloudOff} tone={pendingSyncCount > 0 ? 'orange' : 'green'} size={40} solid={false} />}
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
  const { user, myCareGroup, resetDemoData, demoMode } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  // Remounts the forms after a reset so they show the restored values.
  const [resetCount, setResetCount] = useState(0);

  if (!user) return null;

  return (
    <FormScroll>
      <ProfileForm key={`profile-${resetCount}`} user={user} careGroup={myCareGroup} />
      <PasswordForm key={`password-${resetCount}`} />
      <FontSizeCard />
      <SyncCard />
      {demoMode ? (
      <Section title="Data Demo">
        <Card style={{ paddingVertical: space.xs }}>
          <ListRow
            title="Reset data demo"
            subtitle="Kembalikan semua data ke kondisi awal"
            leading={<IconTile icon={RotateCcw} tone="red" size={40} solid={false} />}
            onPress={() => setConfirmReset(true)}
            accessibilityHint="Meminta konfirmasi sebelum menghapus perubahan"
          />
        </Card>
      </Section>
      ) : null}
      <ResetDemoSheet
        visible={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          resetDemoData();
          setResetCount((n) => n + 1);
        }}
      />
    </FormScroll>
  );
}

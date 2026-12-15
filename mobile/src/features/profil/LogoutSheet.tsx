import { View } from 'react-native';
import { Button, Sheet, Text, colors, space } from '@/ui';

export function LogoutSheet({ visible, onClose, onConfirm }: { visible: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Keluar dari akun?"
      footer={
        <View style={{ gap: space.sm }}>
          <Button label="Keluar" variant="danger" block onPress={onConfirm} />
          <Button label="Batal" variant="secondary" block onPress={onClose} />
        </View>
      }
    >
      <Text variant="callout" color={colors.textSecondary}>
        Kamu perlu memasukkan Nomor WA dan kata sandi lagi untuk masuk kembali.
      </Text>
    </Sheet>
  );
}

import { useEffect } from 'react';
import { View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { TriangleAlert } from 'lucide-react-native';
import { log } from '@/platform/log';
import { Button, IconTile, Text, colors, space } from '@/ui';

/**
 * Friendly full-screen error for expo-router's `ErrorBoundary` exports (root and signed-in layouts).
 * Only the error *name* is logged: messages can carry personal data.
 * Deliberately self-contained (no store/safe-area/navigation context) because it can render when
 * those providers are the thing that failed.
 */
export function ErrorFallback({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    log.error('route error boundary', error?.name ?? 'Error');
  }, [error]);

  return (
    <View
      accessibilityRole="alert"
      style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: space.xxl, gap: space.lg }}
    >
      <IconTile icon={TriangleAlert} tone="orange" size={64} round />
      <View style={{ gap: space.sm, alignItems: 'center' }}>
        <Text variant="title2" align="center" accessibilityRole="header">Ada yang tidak berjalan semestinya</Text>
        <Text variant="callout" color={colors.textSecondary} align="center">
          Maaf, halaman ini gagal dimuat. Datamu tetap tersimpan di perangkat. Coba lagi; kalau masih berulang, tutup lalu buka kembali aplikasinya.
        </Text>
      </View>
      <Button label="Coba lagi" onPress={() => void retry()} accessibilityHint="Memuat ulang halaman ini" />
    </View>
  );
}

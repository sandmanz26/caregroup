import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, View } from 'react-native';
import { Copy, Eye, EyeOff } from 'lucide-react-native';
import { clearSecretClipboard, copySecret, SECRET_CLIPBOARD_TTL_MS } from '@/platform/clipboard';
import { Button } from './Button';
import { Text } from './Text';
import { colors, radius, space } from './theme';

type Props = {
  /** The secret. Pass null/'' once it has been cleared. */
  value: string | null;
  /** Who/what it is for, e.g. "Budi" (shown, not read as part of the secret). */
  caption?: string;
  /** Called when the secret should be dropped from the parent's state (timeout, app backgrounded). */
  onClear: () => void;
  /** Lifetime on screen. */
  ttlMs?: number;
};

const MASK = '••••••••••';

/**
 * Shows a temporary password exactly once: masked by default, "Tampilkan" to reveal, "Salin" to copy.
 * It disappears after 60 s, when the app goes to the background, and when the screen unmounts; a
 * copied value is removed from the clipboard after 60 s if unchanged. The secret is never placed in
 * an accessibility live region — only "Kata sandi sementara dibuat" is announced.
 */
export function OneTimeSecret(props: Props) {
  // Keyed by the value: a new secret starts masked, un-copied, with a fresh timer.
  return props.value ? <Secret key={props.value} {...props} value={props.value} /> : null;
}

function Secret({ value, caption, onClear, ttlMs = SECRET_CLIPBOARD_TTL_MS }: Props & { value: string }) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const onClearRef = useRef(onClear);
  useEffect(() => {
    onClearRef.current = onClear;
  }, [onClear]);

  const drop = useCallback(() => {
    setRevealed(false);
    setCopied(false);
    void clearSecretClipboard();
    onClearRef.current();
  }, []);

  useEffect(() => {
    void AccessibilityInfo.announceForAccessibility('Kata sandi sementara dibuat');
    const timer = setTimeout(drop, ttlMs);
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') drop();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
      void clearSecretClipboard();
    };
  }, [value, ttlMs, drop]);

  async function copy() {
    setCopied(await copySecret(value, ttlMs));
  }

  return (
    <View style={{ gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border }}>
      <Text variant="subhead" color={colors.textSecondary}>
        Kata sandi sementara{caption ? ` untuk ${caption}` : ''}
      </Text>
      {revealed ? (
        <Text variant="title2" selectable style={{ letterSpacing: 1 }}>{value}</Text>
      ) : (
        <Text variant="title2" accessibilityLabel="Kata sandi sementara disembunyikan" style={{ letterSpacing: 2 }}>{MASK}</Text>
      )}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Button
          label={revealed ? 'Sembunyikan' : 'Tampilkan'}
          icon={revealed ? EyeOff : Eye}
          variant="secondary"
          size="sm"
          onPress={() => setRevealed((r) => !r)}
          accessibilityHint="Menampilkan atau menyembunyikan kata sandi sementara"
        />
        <Button label={copied ? 'Tersalin' : 'Salin'} icon={Copy} variant="secondary" size="sm" onPress={copy} accessibilityHint="Menyalin kata sandi sementara ke clipboard" />
      </View>
      <Text variant="footnote" color={colors.textTertiary}>
        Sampaikan ke yang bersangkutan. Kata sandi ini hilang otomatis dalam {Math.round(ttlMs / 1000)} detik dan tidak bisa dilihat lagi.
      </Text>
    </View>
  );
}

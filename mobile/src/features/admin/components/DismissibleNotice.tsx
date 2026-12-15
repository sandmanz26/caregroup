import { View } from 'react-native';
import { Notice, PressableScale, colors, space, Text } from '@/ui';

/** Notice with a "Tutup" action, for messages that carry something to copy (e.g. a generated password). */
export function DismissibleNotice({ kind, text, onDismiss }: { kind: 'success' | 'error'; text: string; onDismiss: () => void }) {
  return (
    <View style={{ gap: space.xs }}>
      <Notice kind={kind} text={text} />
      <PressableScale onPress={onDismiss} accessibilityLabel="Tutup pesan" hitSlop={8} style={{ alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: space.sm }}>
        <Text variant="subhead" color={colors.link}>Tutup</Text>
      </PressableScale>
    </View>
  );
}

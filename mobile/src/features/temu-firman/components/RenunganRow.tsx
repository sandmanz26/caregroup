import { View } from 'react-native';
import { ChevronRight, Heart, Image as ImageIcon, MessageCircle } from 'lucide-react-native';
import type { Renungan } from '@/domain/types';
import { Badge, Card, PressableScale, Text, colors, palette, space } from '@/ui';

export function RenunganRow({ item, done, onOpen }: { item: Renungan; done: boolean; onOpen: () => void }) {
  return (
    <PressableScale onPress={onOpen} pressScale={0.985} accessibilityLabel={`${item.title}. ${item.verse}${done ? '. Selesai' : ''}`} accessibilityHint="Buka renungan lengkap">
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: palette.blue100, alignItems: 'center', justifyContent: 'center' }}>
          <ImageIcon size={18} color={palette.blue700} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="bodyStrong" numberOfLines={1}>{item.title}</Text>
          <Text variant="footnote" color={colors.link}>{item.verse}</Text>
          <View style={{ flexDirection: 'row', gap: space.md, marginTop: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Heart size={12} color={colors.textTertiary} />
              <Text variant="footnote" color={colors.textTertiary}>{item.likes}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <MessageCircle size={12} color={colors.textTertiary} />
              <Text variant="footnote" color={colors.textTertiary}>{item.comments.length}</Text>
            </View>
          </View>
        </View>
        {done ? <Badge label="Selesai" tone="green" /> : null}
        <ChevronRight size={18} color={colors.textTertiary} />
      </Card>
    </PressableScale>
  );
}

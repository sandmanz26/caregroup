import { memo } from 'react';
import { View } from 'react-native';
import { BookOpenText, CheckCircle2 } from 'lucide-react-native';
import { useRenunganListQuery } from '@/application/renungan/queries';
import { Card, PressableScale, Text, colors, shadow, space } from '@/ui';
import { go } from '../navigation';
import { CardTitle } from '../parts';
import { IconDisc } from './IconDisc';

export const TemuFirmanCard = memo(function TemuFirmanCard() {
  const { data: renunganList = [] } = useRenunganListQuery();
  const today = renunganList[0];
  if (!today) return null;
  const done = today.read === true;
  return (
    <PressableScale onPress={() => go('/temu-firman')} pressScale={0.99} accessibilityLabel={`Temu Firman. ${today.title}, ${today.verse}. ${done ? 'Sudah selesai hari ini' : 'Belum selesai'}`} accessibilityHint="Buka Temu Firman">
      <Card style={shadow.raised}>
        <CardTitle title="Temu Firman · Word Encounter" action={<Text variant="subhead" color={colors.link}>Buka ›</Text>} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
          <IconDisc icon={BookOpenText} tone="green" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="bodyStrong">{today.title}</Text>
            <Text variant="footnote" color={colors.link}>{today.verse}</Text>
            {today.verseText ? <Text variant="callout" color={colors.textSecondary} style={{ fontStyle: 'italic', marginTop: space.xs }}>“{today.verseText}”</Text> : null}
            {done ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.sm }}>
                <CheckCircle2 size={15} color={colors.success} />
                <Text variant="subhead" color={colors.success}>Sudah selesai hari ini</Text>
              </View>
            ) : (
              <Text variant="callout" color={colors.textSecondary} style={{ marginTop: space.sm }}>Ketuk untuk membaca ayat & renungan, lalu tandai selesai.</Text>
            )}
          </View>
        </View>
      </Card>
    </PressableScale>
  );
});

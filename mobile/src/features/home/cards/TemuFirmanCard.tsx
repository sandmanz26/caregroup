import { memo } from 'react';
import { View } from 'react-native';
import { BookOpenText, CheckCircle2 } from 'lucide-react-native';
import { useApp } from '@/store';
import { Card, PressableScale, Text, colors, shadow, space } from '@/ui';
import { go } from '../navigation';
import { CardTitle } from '../parts';
import { IconDisc } from './IconDisc';

export const TemuFirmanCard = memo(function TemuFirmanCard() {
  const { user, renunganList, bibleReadingCheckins } = useApp();
  const today = renunganList[0];
  if (!today || !user) return null;
  const done = bibleReadingCheckins.some((c) => c.userId === user.id && c.date === today.date);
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

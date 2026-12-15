import { memo, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { ChevronDown } from 'lucide-react-native';
import { Card, Text, colors, motion, space } from '@/ui';
import { CardTitle } from './parts';

const QA = [
  {
    q: 'Bagaimana cara mengubah data diriku?',
    a: 'Nama, alamat, universitas, dan tanggal lahir bisa kamu ubah sendiri lewat Profil → ikon pengaturan. Untuk data yang tidak bisa diubah sendiri (misalnya Nomor WA yang dipakai masuk), sampaikan ke Leader CG-mu, lalu Leader menyampaikannya ke Admin.',
  },
  {
    q: 'Bagaimana cara pindah Care Group?',
    a: 'Sampaikan keinginanmu kepada Leader CG-mu. Leader meneruskannya ke Admin Utama, lalu Admin yang mengubah keanggotaanmu ke CG yang baru.',
  },
] as const;

const QARow = memo(function QARow({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: withTiming(open ? '180deg' : '0deg', { duration: motion.base }) }] }), [open]);
  return (
    <Animated.View layout={LinearTransition.duration(motion.base)} style={{ paddingVertical: space.xs }}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityLabel={q} accessibilityState={{ expanded: open }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
        <Text variant="bodyStrong" style={{ flex: 1 }}>{q}</Text>
        <Animated.View style={chevron}><ChevronDown size={18} color={colors.textTertiary} /></Animated.View>
      </Pressable>
      {open ? (
        <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)}>
          <Text variant="callout" color={colors.textSecondary} style={{ paddingBottom: space.md }}>{a}</Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
});

/** Expandable Q&A card. `onLayout` lets the Home screen scroll to it from the Q&A shortcut. */
export function QASection({ onLayout }: { onLayout?: (e: LayoutChangeEvent) => void }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  return (
    <Card onLayout={onLayout}>
      <CardTitle title="Q&A" />
      <View>
        {QA.map((item, i) => (
          <View key={item.q} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.separator } : null}>
            <QARow q={item.q} a={item.a} open={openIndex === i} onToggle={() => setOpenIndex(openIndex === i ? null : i)} />
          </View>
        ))}
      </View>
    </Card>
  );
}

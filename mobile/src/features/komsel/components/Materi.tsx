import { useState } from 'react';
import { View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import type { Materi as MateriItem } from '@/domain/types';
import { PressableScale, Text, colors, palette, space } from '@/ui';
import { Panel } from './Panel';

function MateriRow({ item, open, onToggle }: { item: MateriItem; open: boolean; onToggle: () => void }) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Panel gap={space.sm}>
      <PressableScale onPress={onToggle} pressScale={0.985} accessibilityLabel={`${item.week}. ${item.title}. ${item.verse}`}
        accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <View style={{ flex: 1 }}>
          <Text variant="footnote" color={colors.textTertiary}>{item.week}</Text>
          <Text variant="bodyStrong">{item.title}</Text>
          <Text variant="footnote" color={colors.link}>{item.verse}</Text>
        </View>
        <Chevron size={20} color={colors.textTertiary} />
      </PressableScale>
      {open ? (
        <View style={{ gap: space.sm }}>
          <Text variant="callout" color={colors.textSecondary}>{item.summary}</Text>
          {item.questions.length > 0 ? (
            <>
              <Text variant="overline" color={colors.textTertiary} style={{ marginTop: space.xs }}>Pertanyaan diskusi</Text>
              {item.questions.map((q, i) => (
                <View key={q} style={{ flexDirection: 'row', gap: space.sm }}>
                  <Text variant="callout" color={colors.textTertiary}>{i + 1}.</Text>
                  <Text variant="callout" color={palette.ink700} style={{ flex: 1 }}>{q}</Text>
                </View>
              ))}
            </>
          ) : null}
        </View>
      ) : null}
    </Panel>
  );
}

export function Materi({ items }: { items: MateriItem[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <View style={{ gap: space.md }}>
      {items.map((item) => (
        <MateriRow key={item.id} item={item} open={openId === item.id} onToggle={() => setOpenId((cur) => (cur === item.id ? null : item.id))} />
      ))}
    </View>
  );
}

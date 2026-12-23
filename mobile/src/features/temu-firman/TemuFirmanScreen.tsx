import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useMetaQuery } from '@/application/meta/queries';
import { FaithfulJourneyCarousel } from '@/features/shared/FaithfulJourney';
import { useRenunganListQuery } from '@/application/renungan/queries';
import { Card, Sheet, Text, colors, space, KEYBOARD_BEHAVIOR } from '@/ui';
import { RenunganDetail } from './components/RenunganDetail';
import { RenunganRow } from './components/RenunganRow';

/** Distance from the end marker (pt) within which the text counts as read. */
const SCROLL_END_THRESHOLD = 24;

/**
 * Tracks whether the end-of-text marker has been scrolled into view. The marker's y is
 * `cardY + offsetWithinCard`; the viewport is `scrollY + viewportHeight`. Latches once reached.
 */
function useReachedEnd() {
  // `bottom` only ever grows, so "reached" latches without an effect.
  const [bottom, setBottom] = useState(0);
  const [cardY, setCardY] = useState<number | null>(null);
  const [endInCard, setEndInCard] = useState<number | null>(null);

  const grow = (b: number) => setBottom((cur) => Math.max(cur, b));
  const reached = cardY !== null && endInCard !== null && bottom > 0 && bottom >= cardY + endInCard - SCROLL_END_THRESHOLD;

  return {
    reached,
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => grow(e.nativeEvent.contentOffset.y + e.nativeEvent.layoutMeasurement.height),
    onViewportLayout: (e: LayoutChangeEvent) => grow(e.nativeEvent.layout.height),
    onCardLayout: (e: LayoutChangeEvent) => setCardY(e.nativeEvent.layout.y),
    onEndOffset: setEndInCard,
  };
}

/**
 * Temu Firman tab. Uses its own ScrollView (same layout as `Screen`) because "mark done" needs the
 * scroll position, which `Screen` does not expose (gap: Screen has no onScroll/onLayout pass-through).
 */
export default function TemuFirmanScreen() {
  const metaQuery = useMetaQuery();
  const faithfulJourneys = metaQuery.data?.faithfulJourneys ?? [];
  const renunganQuery = useRenunganListQuery();
  const renunganList = useMemo(() => renunganQuery.data ?? [], [renunganQuery.data]);
  const [todayItem, ...pastItems] = renunganList;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(() => renunganList.find((r) => r.id === selectedId) ?? null, [renunganList, selectedId]);
  const track = useReachedEnd();

  const doneDates = useMemo(
    () => new Set(renunganList.filter((item) => item.read).map((item) => item.date)),
    [renunganList],
  );

  return (
    <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        onScroll={track.onScroll}
        onLayout={track.onViewportLayout}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingTop: Platform.OS === 'ios' ? space.md : space.xxl, paddingBottom: space.xxxl, paddingHorizontal: space.lg, gap: space.xl }}
      >
        <View style={{ paddingHorizontal: space.xxs }}>
          <Text variant="overline" color={colors.link} style={{ marginBottom: 2 }}>Word Encounter</Text>
          <Text variant="largeTitle" accessibilityRole="header">Temu Firman</Text>
        </View>

        {renunganQuery.isLoading ? (
          <Text variant="callout" color={colors.textSecondary}>Memuat renungan...</Text>
        ) : null}
        {todayItem ? (
          <Card onLayout={track.onCardLayout} style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
              <Text variant="headline" accessibilityRole="header">Hari ini</Text>
              <Text variant="subhead" color={colors.textSecondary} numberOfLines={1} style={{ flex: 1 }} align="right">{todayItem.title}</Text>
            </View>
            <RenunganDetail item={todayItem} isToday reachedEnd={track.reached} onEndOffset={track.onEndOffset} />
          </Card>
        ) : null}

        <View style={{ gap: space.sm }}>
          <Text variant="headline" accessibilityRole="header">Faithful Journey</Text>
          <Text variant="footnote" color={colors.textTertiary}>
            Empat perjalanan imanmu: {faithfulJourneys.map((j) => `${j.emoji} ${j.en}`).join(' · ')}. Ketuk gambar untuk melihat tangganya.
          </Text>
          <FaithfulJourneyCarousel />
        </View>

        {pastItems.length > 0 ? (
          <View style={{ gap: space.sm }}>
            <Text variant="headline" accessibilityRole="header">Renungan Sebelumnya</Text>
            {pastItems.map((item) => (
              <RenunganRow key={item.id} item={item} done={doneDates.has(item.date)} onOpen={() => setSelectedId(item.id)} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      <Sheet visible={!!selected} onClose={() => setSelectedId(null)} title={selected?.title}>
        {selected ? <RenunganDetail item={selected} isToday={false} /> : null}
      </Sheet>
    </KeyboardAvoidingView>
  );
}

import { memo, useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Image, type ImageSource } from 'expo-image';
import { useMyJourneyQuery } from '@/application/me/queries';
import { useMetaQuery } from '@/application/meta/queries';
import type { AppMeta } from '@/domain/entities/meta';
import { windowLabel } from '@/domain/logic';
import type { FaithfulJourney, FaithfulJourneyId, JourneyProgress, Tier, TierColor, TierStats } from '@/domain/types';
import { Badge, PressableScale, ProgressBar, Sheet, Text, colors, radius, shadow, space, tones, type Tone } from '@/ui';

const IMAGES: Record<FaithfulJourneyId, ImageSource> = {
  rooted: require('../../../assets/journey/rooted.png'),
  branching: require('../../../assets/journey/branching.png'),
  growing: require('../../../assets/journey/growing.png'),
  fruitful: require('../../../assets/journey/fruitful.png'),
};

const JOURNEY_TONE: Record<FaithfulJourneyId, Tone> = { rooted: 'green', branching: 'blue', growing: 'orange', fruitful: 'red' };
const UNIT = { rooted: 'hari', branching: 'orang', growing: 'kali hadir' } as const;
const TIER_TONE: Record<TierColor, Tone> = { hijau: 'green', kuning: 'orange', merah: 'red', coklat: 'coklat' };

function journeyTiers(meta: AppMeta, id: FaithfulJourneyId): readonly Tier[] | null {
  if (id === 'rooted') return meta.readingTiers;
  if (id === 'branching') return meta.invitationTiers;
  if (id === 'growing') return meta.cgGrowthTiers;
  return null;
}

const CARD_WIDTH = 156;
const CARD_GAP = space.md;

const shortName = (j: FaithfulJourney) => j.name.replace('Perjalanan ', '');

function LadderRow({ label, achieved, right, badge }: { label: string; achieved: boolean; right?: string; badge: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, minHeight: 32 }}>
      <Text variant={achieved ? 'bodyStrong' : 'body'} color={achieved ? colors.text : colors.textTertiary} style={{ flexShrink: 1 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        {right ? <Text variant="footnote" color={colors.textTertiary}>{right}</Text> : null}
        {badge}
      </View>
    </View>
  );
}

function TierLadder({ tiers, stats, unit }: { tiers: readonly Tier[]; stats: TierStats; unit: string }) {
  const currentIndex = stats.currentTier ? tiers.findIndex((t) => t.id === stats.currentTier?.id) : -1;
  return (
    <View style={{ gap: space.xs }}>
      {[...tiers].reverse().map((tier) => {
        const achieved = currentIndex >= 0 && tiers.indexOf(tier) >= currentIndex;
        return (
          <LadderRow
            key={tier.id}
            label={tier.label}
            achieved={achieved}
            right={`${tier.threshold} ${unit} / ${windowLabel(tier.windowDays)}`}
            badge={achieved ? <Badge label="Tercapai" tone={TIER_TONE[tier.color]} /> : <Badge label="-" />}
          />
        );
      })}
    </View>
  );
}

function RoleLadder({ stageIndex, stages }: { stageIndex: number; stages: AppMeta['roleProgressionStages'] }) {
  return (
    <View style={{ gap: space.xs }}>
      {stages.map((s, i) => (
        <LadderRow
          key={s.id}
          label={s.label}
          achieved={i <= stageIndex}
          badge={
            i < stageIndex ? <Badge label="Terlewati" tone="green" />
              : i === stageIndex ? <Badge label="Sekarang" tone="blue" />
                : <Badge label="-" />
          }
        />
      ))}
    </View>
  );
}

function JourneyDetail({ journey, progress, meta }: { journey: FaithfulJourney; progress: JourneyProgress; meta: AppMeta }) {
  const tiers = journeyTiers(meta, journey.id);
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Image source={IMAGES[journey.id]} accessibilityLabel={journey.en} contentFit="cover" style={{ width: 96, height: 96, borderRadius: radius.lg }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="bodyStrong">{journey.en}</Text>
          <Text variant="callout" color={colors.textSecondary}>Kesan: {journey.kesan}</Text>
          <Text variant="subhead" color={colors.link} style={{ marginTop: 4 }}>{progress[journey.id].meta}</Text>
        </View>
      </View>
      <Text variant="callout" color={colors.textSecondary}>{journey.source}</Text>
      <View style={{ gap: space.sm }}>
        <Text variant="overline" color={colors.textTertiary} accessibilityRole="header">Tangga perjalanan</Text>
        {journey.id === 'fruitful' || !tiers ? (
          <RoleLadder stageIndex={progress.fruitful.stageIndex} stages={meta.roleProgressionStages} />
        ) : (
          <TierLadder
            tiers={tiers}
            stats={progress[journey.id].stats}
            unit={UNIT[journey.id as 'rooted' | 'branching' | 'growing']}
          />
        )}
      </View>
    </View>
  );
}

const JourneyCard = memo(function JourneyCard({ journey, pct, meta, onPress }: { journey: FaithfulJourney; pct: number; meta: string; onPress: (id: FaithfulJourneyId) => void }) {
  const tone = JOURNEY_TONE[journey.id];
  return (
    <PressableScale
      onPress={() => onPress(journey.id)}
      haptic
      accessibilityLabel={`${journey.name}. ${meta}`}
      accessibilityHint="Buka penjelasan dan tangga perjalanan"
      style={[{ width: CARD_WIDTH, padding: space.sm, borderRadius: radius.lg, backgroundColor: tones[tone].bg, gap: space.sm }, shadow.card]}
    >
      <Image source={IMAGES[journey.id]} contentFit="cover" accessibilityIgnoresInvertColors style={{ width: '100%', aspectRatio: 1, borderRadius: radius.md }} />
      <View style={{ paddingHorizontal: space.xs, gap: 2 }}>
        <Text variant="bodyStrong" numberOfLines={1}>{journey.emoji} {shortName(journey)}</Text>
        <Text variant="caption" color={colors.textTertiary} style={{ fontStyle: 'italic' }}>{journey.en}</Text>
        <View style={{ marginVertical: space.xs }}><ProgressBar value={pct} tone={tone} /></View>
        <Text variant="caption" color={colors.textSecondary} numberOfLines={2} style={{ minHeight: 28 }}>{meta}</Text>
      </View>
    </PressableScale>
  );
});

/** Four illustrated journey cards (snap carousel). Tapping one opens the explanation + ladder. */
export function FaithfulJourneyCarousel() {
  const journeyQuery = useMyJourneyQuery();
  const metaQuery = useMetaQuery();
  const [openId, setOpenId] = useState<FaithfulJourneyId | null>(null);
  const progress = journeyQuery.data ?? null;
  const meta = metaQuery.data ?? null;
  const close = useCallback(() => setOpenId(null), []);
  const open = meta?.faithfulJourneys.find((j) => j.id === openId) ?? null;
  const cardMetrics = useMemo(() => {
    if (!progress) return null;
    return {
      rooted: { pct: progress.rooted.pct, meta: progress.rooted.meta },
      branching: { pct: progress.branching.pct, meta: progress.branching.meta },
      growing: { pct: progress.growing.pct, meta: progress.growing.meta },
      fruitful: { pct: progress.fruitful.pct, meta: progress.fruitful.meta },
    };
  }, [progress]);
  if (!progress || !meta || !cardMetrics) return null;

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + CARD_GAP}
        snapToAlignment="start"
        style={{ marginHorizontal: -space.lg, overflow: 'visible' }}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingVertical: space.sm, gap: CARD_GAP }}
      >
        {meta.faithfulJourneys.map((j) => (
          <JourneyCard key={j.id} journey={j} pct={cardMetrics[j.id].pct} meta={cardMetrics[j.id].meta} onPress={setOpenId} />
        ))}
      </ScrollView>
      <Sheet visible={!!open} onClose={close} title={open ? `${open.emoji} ${open.name}` : ''}>
        {open ? <JourneyDetail journey={open} progress={progress} meta={meta} /> : null}
      </Sheet>
    </>
  );
}

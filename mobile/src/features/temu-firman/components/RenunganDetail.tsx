import { useRef, useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { CheckCircle2, Heart, Image as ImageIcon, Lock, MessageCircle, Share2, Volume2 } from 'lucide-react-native';
import { formatLongDate } from '@/domain/logic';
import type { Renungan } from '@/domain/types';
import { useAuthStore } from '@/application/auth/authStore';
import {
  useAddRenunganCommentMutation,
  useRenunganCheckinMutation,
  useToggleRenunganLikeMutation,
} from '@/application/renungan/queries';
import { shareText } from '@/platform/actions';
import { Button, Divider, Notice, PressableScale, Text, TextField, colors, palette, radius, space, KEYBOARD_BEHAVIOR } from '@/ui';

type Props = {
  item: Renungan;
  /** Today's renungan can be marked done; past ones (in the sheet) cannot. */
  isToday: boolean;
  reachedEnd?: boolean;
  /** Y of the end-of-text marker relative to this component's parent (for scroll-to-end tracking). */
  onEndOffset?: (y: number) => void;
};

function VerseBlock({ item }: { item: Renungan }) {
  return (
    <View style={{ backgroundColor: palette.green50, borderRadius: radius.md, padding: space.lg, gap: 6 }}>
      <Text variant="overline" color={palette.green600}>Ayat</Text>
      {item.verseText ? <Text variant="scripture">“{item.verseText}”</Text> : null}
      <Text variant="subhead" color={palette.green600}>{item.verse}</Text>
    </View>
  );
}

function CommentSection({ item }: { item: Renungan }) {
  const user = useAuthStore((state) => state.user);
  const addComment = useAddRenunganCommentMutation();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const alreadyCommented = item.comments.some((c) => c.userId === user?.id);

  async function submit() {
    if (!text.trim() || addComment.isPending) return;
    setError('');
    try {
      await addComment.mutateAsync({ renunganId: item.id, text: text.trim() });
      setText('');
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Komentar gagal dikirim.');
    }
  }

  return (
    <View style={{ gap: space.sm }}>
      {item.comments.map((c) => (
        <Text key={c.id} variant="callout" color={palette.ink600}>
          <Text variant="callout" weight="PlusJakartaSans_700Bold">{c.memberName}</Text> {c.text}
        </Text>
      ))}
      {alreadyCommented ? (
        <Text variant="footnote" color={colors.textTertiary}>Kamu sudah memberi komentar di renungan ini.</Text>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm }}>
          <View style={{ flex: 1 }}>
            <TextField value={text} onChangeText={(v) => { setText(v); setError(''); }} placeholder="Tulis komentar… (1x per orang)" accessibilityLabel="Tulis komentar"
              returnKeyType="send" onSubmitEditing={() => void submit()} />
          </View>
          <Button label="Kirim" onPress={() => void submit()} disabled={!text.trim() || addComment.isPending} loading={addComment.isPending} />
        </View>
      )}
      {error ? <Notice kind="error" text={error} /> : null}
    </View>
  );
}

function ActionBar({ item }: { item: Renungan }) {
  const toggleLike = useToggleRenunganLikeMutation();
  const liked = item.likedByMe === true;

  function share() {
    void shareText(`${item.title}\n${item.verse}\n\nRenungan harian Shema — Temu Firman`);
  }

  const tint = liked ? colors.link : colors.textSecondary;
  const rowStyle = { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl }}>
      <PressableScale onPress={() => toggleLike.mutate(item.id)} haptic accessibilityLabel={liked ? `Batal suka, ${item.likes} suka` : `Suka, ${item.likes} suka`}
        accessibilityState={{ selected: liked }} style={rowStyle}>
        <Heart size={18} color={tint} fill={liked ? colors.link : 'none'} />
        <Text variant="subhead" color={tint}>{item.likes}</Text>
      </PressableScale>
      <View accessible accessibilityLabel={`${item.comments.length} komentar`} style={rowStyle}>
        <MessageCircle size={18} color={colors.textSecondary} />
        <Text variant="subhead" color={colors.textSecondary}>{item.comments.length}</Text>
      </View>
      <PressableScale onPress={share} accessibilityLabel="Bagikan renungan" style={rowStyle}>
        <Share2 size={18} color={colors.textSecondary} />
        <Text variant="subhead" color={colors.textSecondary}>Bagikan</Text>
      </PressableScale>
    </View>
  );
}

function MarkDoneButton({ item, reachedEnd }: { item: Renungan; reachedEnd: boolean }) {
  const checkin = useRenunganCheckinMutation();
  const done = item.read === true;
  if (done) return <Button label="Sudah selesai saat teduh hari ini" variant="success" icon={CheckCircle2} block disabled />;
  if (!reachedEnd) return <Button label="Baca sampai selesai untuk menandai" variant="secondary" icon={Lock} block disabled />;
  return (
    <Button
      label="Tandai Selesai Saat Teduh"
      icon={CheckCircle2}
      block
      loading={checkin.isPending}
      onPress={() => checkin.mutate(item.id)}
    />
  );
}

/** Full renungan: verse, illustration, audio chip, text, prayer guide, actions, comments. */
export function RenunganDetail({ item, isToday, reachedEnd = false, onEndOffset }: Props) {
  const [playing, setPlaying] = useState(false);
  const rootY = useRef<number | null>(null);
  const markerY = useRef<number | null>(null);

  const report = () => {
    if (rootY.current !== null && markerY.current !== null) onEndOffset?.(rootY.current + markerY.current);
  };

  return (
    <KeyboardAvoidingView
      behavior={KEYBOARD_BEHAVIOR}
      onLayout={(e) => { rootY.current = e.nativeEvent.layout.y; report(); }}
      style={{ gap: space.md }}
    >
      <Text variant="footnote" color={colors.textTertiary}>{formatLongDate(item.date)}</Text>
      <VerseBlock item={item} />
      <View accessibilityLabel={item.image?.caption || 'Ilustrasi renungan'} style={{ height: 160, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
        <ImageIcon size={28} color={colors.textSecondary} />
        <Text variant="footnote" color={colors.textSecondary}>{item.image?.caption || 'Ilustrasi renungan'}</Text>
      </View>
      <PressableScale onPress={() => setPlaying((v) => !v)} accessibilityLabel={playing ? 'Hentikan audio renungan' : item.audioLabel} accessibilityState={{ selected: playing }}
        style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.border }}>
        <Volume2 size={16} color={colors.textSecondary} />
        <Text variant="subhead" color={colors.textSecondary}>{playing ? 'Memutar renungan…' : item.audioLabel}</Text>
      </PressableScale>
      <View style={{ gap: space.md }}>
        {item.text.map((p) => <Text key={p} variant="body" color={palette.ink600}>{p}</Text>)}
      </View>
      <View onLayout={(e) => { markerY.current = e.nativeEvent.layout.y; report(); }} />
      <View style={{ backgroundColor: colors.separator, borderRadius: radius.sm, padding: space.md, gap: 4 }}>
        <Text variant="overline" color={colors.textTertiary}>Penuntun Doa</Text>
        <Text variant="callout" color={palette.ink600}>{item.prayerGuide}</Text>
      </View>
      <Divider />
      <ActionBar item={item} />
      <Divider />
      <CommentSection item={item} />
      {isToday ? <MarkDoneButton item={item} reachedEnd={reachedEnd} /> : null}
    </KeyboardAvoidingView>
  );
}

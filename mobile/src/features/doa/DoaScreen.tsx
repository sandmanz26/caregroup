import { useCallback, useState } from 'react';
import { FlatList, Switch, View } from 'react-native';
import { Stack } from 'expo-router';
import { HandHeart, Plus } from 'lucide-react-native';
import { prayerCategories } from '@/domain/data/seed';
import { formatShortDate, prayerAuthor } from '@/domain/logic';
import type { Prayer, PrayerCategory } from '@/domain/types';
import { useApp } from '@/store';
import { Badge, Button, Card, EmptyState, PressableScale, SelectField, Sheet, Text, TextField, colors, palette, radius, space, type Option } from '@/ui';

const categoryOptions: Option<PrayerCategory>[] = prayerCategories.map((c) => ({ value: c, label: c }));

function PrayerCard({ prayer, prayed, onPray }: { prayer: Prayer; prayed: boolean; onPray: (id: string) => void }) {
  return (
    <Card style={{ gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>{prayerAuthor(prayer)}</Text>
        <Badge label={prayer.category} tone="ink" />
        <Text variant="footnote" color={colors.textTertiary}>{formatShortDate(prayer.date)}</Text>
      </View>
      <Text variant="callout" color={colors.textSecondary}>{prayer.text}</Text>
      <PressableScale onPress={() => onPray(prayer.id)} haptic disabled={prayed} accessibilityLabel={`${prayed ? 'Sudah didoakan' : 'Doakan'}, ${prayer.prayedCount} orang`}
        accessibilityState={{ selected: prayed, disabled: prayed }}
        style={{ alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.lg, borderRadius: radius.pill, borderWidth: 1,
          borderColor: prayed ? palette.green500 : colors.border, backgroundColor: prayed ? palette.green50 : colors.surface }}>
        <HandHeart size={16} color={prayed ? palette.green600 : colors.textSecondary} />
        <Text variant="subhead" color={prayed ? palette.green600 : colors.textSecondary}>{prayed ? 'Sudah didoakan' : 'Doakan'} · {prayer.prayedCount}</Text>
      </PressableScale>
    </Card>
  );
}

type PrayerInput = { name: string; category: PrayerCategory; text: string; isAnonymous: boolean };

function PrayerForm({ defaultName, onSubmit }: { defaultName: string; onSubmit: (input: PrayerInput) => void }) {
  const [anonymous, setAnonymous] = useState(true);
  const [name, setName] = useState(defaultName);
  const [category, setCategory] = useState<PrayerCategory>('Kesehatan');
  const [text, setText] = useState('');
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">Kirim sebagai anonim</Text>
          <Text variant="footnote" color={colors.textSecondary}>
            {anonymous ? 'Namamu tidak ditampilkan pada pokok doa ini.' : 'Namamu tampil pada pokok doa ini.'}
          </Text>
        </View>
        <Switch value={anonymous} onValueChange={setAnonymous} accessibilityLabel="Kirim sebagai anonim" trackColor={{ true: palette.blue500, false: colors.border }} />
      </View>
      {!anonymous ? <TextField label="Nama" value={name} onChangeText={setName} autoCapitalize="words" returnKeyType="next" /> : null}
      <SelectField label="Kategori" value={category} options={categoryOptions} onChange={setCategory} />
      <TextField label="Pokok doa" value={text} onChangeText={setText} placeholder="Tuliskan pokok doamu..." multiline />
      <Button label="Kirim" block onPress={() => onSubmit({ name: name.trim(), category, text: text.trim(), isAnonymous: anonymous })} disabled={!text.trim()} />
    </View>
  );
}

const Separator = () => <View style={{ height: space.md }} />;

/**
 * Stack screen (Super Admin and Coach only, see the route guard): the navigator draws the "Pokok Doa"
 * title; "Tambah" lives in the native header.
 */
export default function DoaScreen() {
  const { user, prayers, addPrayer, prayFor, prayedIds } = useApp();
  const [showForm, setShowForm] = useState(false);
  const renderItem = useCallback(
    ({ item }: { item: Prayer }) => <PrayerCard prayer={item} prayed={prayedIds.includes(item.id)} onPray={prayFor} />,
    [prayedIds, prayFor],
  );

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <Button label="Tambah" icon={Plus} size="sm" onPress={() => setShowForm(true)} accessibilityHint="Buka formulir pokok doa" /> }} />
      <FlatList
        data={prayers}
        keyExtractor={(p) => p.id}
        renderItem={renderItem}
        extraData={prayedIds}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={<Text variant="callout" color={colors.textSecondary} style={{ marginBottom: space.md }}>Saling mendoakan sebagai satu Care Group</Text>}
        ListEmptyComponent={<EmptyState title="Belum ada pokok doa" body="Ketuk Tambah untuk menuliskan pokok doa pertama." />}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xxxl }}
        initialNumToRender={8}
        windowSize={7}
      />
      <Sheet visible={showForm} onClose={() => setShowForm(false)} title="Tambah Pokok Doa">
        <PrayerForm defaultName={user?.name ?? ''} onSubmit={(input) => { addPrayer(input); setShowForm(false); }} />
      </Sheet>
    </>
  );
}

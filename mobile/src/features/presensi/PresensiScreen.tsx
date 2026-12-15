import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, View } from 'react-native';
import { HandHelping } from 'lucide-react-native';
import { presensiPelayananGroups } from '@/domain/data/seed';
import { dateOptions, formatLongDate, TODAY } from '@/domain/logic';
import { useApp } from '@/store';
import { Badge, Button, Card, Divider, EmptyState, Notice, Screen, SelectField, Section, Text, TextField, colors, space, type Option, KEYBOARD_BEHAVIOR } from '@/ui';

const DATE_WINDOW_DAYS = 14;

const roleOptions: Option[] = presensiPelayananGroups.flatMap((g) => g.items.map((name) => ({ value: name, label: name, group: g.group })));
/** The last 14 days ending TODAY (a plain select instead of a native date picker — no extra dependency). */
const pastDateOptions = dateOptions('past', DATE_WINDOW_DAYS);

/**
 * Used at the tab `/presensi` (`inStack={false}`: draws its own large title) and at the stack route
 * `/presensi-pelayanan` (`inStack`: the navigator already draws a large-title header, so no title here).
 * The two thin route files pick the mode explicitly.
 */
export default function PresensiScreen({ inStack }: { inStack: boolean }) {
  const { user, myCareGroup, pelayananCheckins, checkInPelayanan } = useApp();
  const [roleName, setRoleName] = useState('');
  const [date, setDate] = useState<string>(TODAY);
  const [note, setNote] = useState('');
  const [justCheckedIn, setJustCheckedIn] = useState(false);

  const myCheckins = useMemo(
    () => pelayananCheckins.filter((c) => c.memberId === user?.memberId).sort((a, b) => b.date.localeCompare(a.date)),
    [pelayananCheckins, user?.memberId],
  );

  const title = inStack ? undefined : 'Presensi Pelayanan';
  const intro = myCareGroup ? 'Tandai kehadiranmu setiap kali bertugas melayani.' : 'Catat kehadiranmu saat bertugas melayani.';

  function submit() {
    if (!roleName || !date) return;
    checkInPelayanan({ roleName, note, date });
    setRoleName('');
    setDate(TODAY);
    setNote('');
    setJustCheckedIn(true);
  }
  const edit = <T,>(set: (v: T) => void) => (v: T) => { set(v); setJustCheckedIn(false); };

  return (
    <Screen title={title} subtitle={inStack ? undefined : intro} hasNavHeader={inStack}>
      {inStack ? <Text variant="callout" color={colors.textSecondary}>{intro}</Text> : null}
      {!myCareGroup ? (
        <EmptyState title="Belum tergabung dengan Care Group" body="Presensi pelayanan bisa diisi setelah kamu tergabung dalam salah satu Care Group." />
      ) : (
        <>
          <Section title="Hadir Melayani">
            <KeyboardAvoidingView behavior={KEYBOARD_BEHAVIOR}>
              <Card style={{ gap: space.md }}>
                <SelectField label="Pelayanan" value={roleName} options={roleOptions} placeholder="Pilih pelayanan yang kamu jalani" onChange={edit(setRoleName)} sheetTitle="Pilih pelayanan" />
                <SelectField label="Tanggal" value={date} options={pastDateOptions} onChange={edit(setDate)} sheetTitle="Pilih tanggal" />
                <TextField label="Catatan (opsional)" value={note} onChangeText={edit(setNote)} placeholder="Ibadah pukul 07.00, dst." returnKeyType="done" />
                <Button label="Tandai Hadir" icon={HandHelping} block onPress={submit} disabled={!roleName || !date} />
                {justCheckedIn ? <Notice kind="success" text="Presensi tercatat" /> : null}
              </Card>
            </KeyboardAvoidingView>
          </Section>

          <Section title="Riwayat Presensimu">
            {myCheckins.length === 0 ? (
              <EmptyState title="Belum ada riwayat" body="Presensi pelayananmu akan muncul di sini." />
            ) : (
              <Card padded={false} style={{ paddingHorizontal: space.lg }}>
                {myCheckins.map((c, i) => (
                  <View key={c.id}>
                    {i > 0 ? <Divider /> : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 56, paddingVertical: space.md }}>
                      <View style={{ flex: 1 }}>
                        <Text variant="bodyStrong">{c.roleName}</Text>
                        <Text variant="footnote" color={colors.textTertiary}>{formatLongDate(c.date)}{c.note ? ` · ${c.note}` : ''}</Text>
                      </View>
                      <Badge label="Hadir" tone="green" />
                    </View>
                  </View>
                ))}
              </Card>
            )}
          </Section>
        </>
      )}
    </Screen>
  );
}

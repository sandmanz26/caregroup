import { useMemo } from 'react';
import { View } from 'react-native';
import { useResolveTransferMutation, useTransfersQuery } from '@/application/transfer/queries';
import { Badge, Button, Card, colors, List, ListRow, space, Text } from '@/ui';
import { formatShortDate } from '@/domain/logic';

export function TransferRequestsCard() {
  const { data: transferRequests = [] } = useTransfersQuery();
  const resolve = useResolveTransferMutation();
  const waiting = useMemo(() => transferRequests.filter((r) => r.status === 'menunggu'), [transferRequests]);
  const resolved = useMemo(() => transferRequests.filter((r) => r.status !== 'menunggu'), [transferRequests]);

  return (
    <Card style={{ gap: space.md }}>
      <Text variant="headline" accessibilityRole="header">Permintaan Pindah dari Leader</Text>
      {waiting.length === 0 && resolved.length === 0 ? (
        <Text variant="callout" color={colors.textTertiary}>Belum ada permintaan. Leader meneruskan keinginan pindah CG anggotanya ke sini.</Text>
      ) : null}
      {waiting.map((r) => (
        <View key={r.id} style={{ gap: space.sm }}>
          <View>
            <Text variant="bodyStrong">{r.memberName}</Text>
            <Text variant="footnote" color={colors.textSecondary}>{r.fromGroupName} → {r.toGroupName}</Text>
            <Text variant="footnote" color={colors.textTertiary}>Diteruskan {r.requestedBy} · {formatShortDate(r.date)}{r.reason ? ` · ${r.reason}` : ''}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Button
                label="Pindahkan"
                block
                loading={resolve.isPending}
                accessibilityHint={`Pindahkan ${r.memberName} ke ${r.toGroupName}`}
                onPress={() => resolve.mutate({ id: r.id, approve: true })}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label="Tolak"
                variant="secondary"
                block
                loading={resolve.isPending}
                accessibilityHint={`Tolak permintaan pindah ${r.memberName}`}
                onPress={() => resolve.mutate({ id: r.id, approve: false })}
              />
            </View>
          </View>
        </View>
      ))}
      {resolved.length > 0 ? (
        <List>
          {resolved.map((r) => (
            <ListRow
              key={r.id}
              title={`${r.memberName} → ${r.toGroupName}`}
              trailing={<Badge label={r.status} tone={r.status === 'dipindahkan' ? 'green' : 'ink'} />}
            />
          ))}
        </List>
      ) : null}
    </Card>
  );
}

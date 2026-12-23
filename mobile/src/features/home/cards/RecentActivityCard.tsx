import { memo } from 'react';
import { ScrollView } from 'react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useCareGroupDetailQuery } from '@/application/care-group/queries';
import { formatShortDate } from '@/domain/logic';
import { Card, space } from '@/ui';
import { CardTitle } from '../parts';
import { PhotoPlaceholder } from './PhotoPlaceholder';

export const RecentActivityCard = memo(function RecentActivityCard() {
  const user = useAuthStore((state) => state.user);
  const { data: myCareGroup } = useCareGroupDetailQuery(user?.careGroupId);
  const photos = myCareGroup?.activityPhotos ?? [];
  if (photos.length === 0) return null;
  return (
    <Card>
      <CardTitle title="Kegiatan CG Terbaru" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
        {photos.map((p) => <PhotoPlaceholder key={p.id} caption={p.caption} footer={formatShortDate(p.date)} width={192} height={128} />)}
      </ScrollView>
    </Card>
  );
});

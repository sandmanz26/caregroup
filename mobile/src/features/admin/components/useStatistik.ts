import { useMemo } from 'react';
import { summarizeStatistik, type StatistikSummary } from '@/domain/logic';
import type { CareGroup } from '@/domain/types';
import { useApp } from '@/store';

/** Statistik summary for the given groups (one for a Leader, all coached groups for a Coach). */
export function useStatistik(groups: CareGroup[]): StatistikSummary {
  const { allUsers, bibleReadingCheckins, invitations } = useApp();
  return useMemo(
    () => summarizeStatistik({ allUsers, bibleReadingCheckins, invitations }, groups),
    [allUsers, bibleReadingCheckins, invitations, groups],
  );
}

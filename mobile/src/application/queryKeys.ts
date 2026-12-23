export const queryKeys = {
  meta: {
    all: ['meta'] as const,
  },
  careGroup: {
    all: ['care-groups'] as const,
    list: () => [...queryKeys.careGroup.all, 'list'] as const,
    details: () => [...queryKeys.careGroup.all, 'details'] as const,
    directory: () => [...queryKeys.careGroup.all, 'directory'] as const,
    detail: (groupId: string) => [...queryKeys.careGroup.all, 'detail', groupId] as const,
    statistics: () => [...queryKeys.careGroup.all, 'statistics'] as const,
  },
  me: {
    all: ['me'] as const,
    journey: () => [...queryKeys.me.all, 'journey'] as const,
    growth: () => [...queryKeys.me.all, 'growth'] as const,
    invitations: () => [...queryKeys.me.all, 'invitations'] as const,
  },
  event: {
    all: ['events'] as const,
    list: (filters: { category?: string; from?: string; to?: string } = {}) =>
      [...queryKeys.event.all, filters.category ?? 'all', filters.from ?? '', filters.to ?? ''] as const,
  },
  announcement: {
    all: ['announcements'] as const,
  },
  materi: {
    all: ['materi'] as const,
  },
  renungan: {
    all: ['renungan'] as const,
    list: () => [...queryKeys.renungan.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.renungan.all, 'detail', id] as const,
  },
  prayer: {
    all: ['prayers'] as const,
  },
  transfer: {
    all: ['transfer-requests'] as const,
    list: (status?: string) => [...queryKeys.transfer.all, status ?? 'all'] as const,
  },
  serviceApplication: {
    all: ['service-applications'] as const,
  },
  pelayanan: {
    all: ['pelayanan'] as const,
    my: () => [...queryKeys.pelayanan.all, 'me'] as const,
    list: () => [...queryKeys.pelayanan.all, 'list'] as const,
    recap: () => [...queryKeys.pelayanan.all, 'recap'] as const,
  },
  user: {
    all: ['users'] as const,
    list: (role?: string) => [...queryKeys.user.all, 'list', role ?? 'all'] as const,
    pending: () => [...queryKeys.user.all, 'pending'] as const,
  },
} as const

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { Comment, Renungan } from '@/domain/types'

export function useRenunganListQuery(options: { enabled?: boolean } = {}) {
  const { renunganRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.renungan.list(),
    queryFn: () => renunganRepository.listRenungan(),
    enabled: authenticated && (options.enabled ?? true),
  })
}

export function useRenunganDetailQuery(id: string | null | undefined, options: { enabled?: boolean } = {}) {
  const { renunganRepository } = useAppServices()
  const authenticated = useAuthStore((state) => state.status === 'authenticated')
  return useQuery({
    queryKey: queryKeys.renungan.detail(id ?? ''),
    queryFn: () => renunganRepository.getDetail(id as string),
    enabled: authenticated && !!id && (options.enabled ?? true),
  })
}

export function useToggleRenunganLikeMutation() {
  const { renunganRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (renunganId: string) => renunganRepository.toggleLike(renunganId),
    toSyncEntry: (renunganId) => ({ action: 'toggleRenunganLike', args: [renunganId] }),
    offlineResult: (renunganId, qc) => {
      const item = (qc.getQueryData<Renungan[]>(queryKeys.renungan.list()) ?? []).find((r) => r.id === renunganId)
      const liked = item?.likedByMe === true
      return { liked: !liked, likes: Math.max(0, (item?.likes ?? 0) + (liked ? -1 : 1)) }
    },
    onSuccess: (result, renunganId) => {
      queryClient.setQueryData<Renungan[]>(queryKeys.renungan.list(), (old) =>
        old?.map((item) =>
          item.id === renunganId ? { ...item, likes: result.likes, likedByMe: result.liked } : item,
        ),
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.renungan.all })
    },
  })
}

export function useAddRenunganCommentMutation() {
  const { renunganRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: ({ renunganId, text }: { renunganId: string; text: string }) =>
      renunganRepository.addComment(renunganId, text),
    toSyncEntry: ({ renunganId, text }) => ({ action: 'addRenunganComment', args: [renunganId, text] }),
    optimistic: ({ renunganId, text }, qc) => {
      const user = useAuthStore.getState().user
      const comment: Comment = {
        id: `temp-comment-${Date.now()}`,
        userId: user?.id ?? null,
        memberName: user?.name ?? 'Saya',
        text,
        date: new Date().toISOString().slice(0, 10),
      }
      qc.setQueryData<Renungan[]>(queryKeys.renungan.list(), (old) =>
        old?.map((item) =>
          item.id === renunganId && !item.comments.some((c) => c.userId === (user?.id ?? null))
            ? { ...item, comments: [...item.comments, comment] }
            : item,
        ),
      )
    },
    offlineResult: () => undefined as unknown as Comment,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.renungan.all })
    },
  })
}

export function useRenunganCheckinMutation() {
  const { renunganRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (renunganId: string) => renunganRepository.checkin(renunganId),
    toSyncEntry: () => ({ action: 'markSaatTeduhDone', args: [] }),
    offlineResult: (renunganId, qc) => {
      const item = (qc.getQueryData<Renungan[]>(queryKeys.renungan.list()) ?? []).find((r) => r.id === renunganId)
      return { date: item?.date ?? new Date().toISOString().slice(0, 10), alreadyDone: false }
    },
    onSuccess: (_result, renunganId) => {
      queryClient.setQueryData<Renungan[]>(queryKeys.renungan.list(), (old) =>
        old?.map((item) => (item.id === renunganId ? { ...item, read: true } : item)),
      )
      void queryClient.invalidateQueries({ queryKey: queryKeys.renungan.all })
    },
  })
}

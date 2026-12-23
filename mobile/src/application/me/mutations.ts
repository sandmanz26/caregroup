import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/application/auth/authStore'
import { queryKeys } from '@/application/queryKeys'
import { useAppServices } from '@/application/services/AppServicesProvider'
import { useOfflineMutation } from '@/application/sync/offlineMutation'
import type { MyInvitation } from '@/domain/entities/me'

export function useAddInvitationMutation() {
  const { meRepository } = useAppServices()
  const queryClient = useQueryClient()
  return useOfflineMutation({
    mutationFn: (invitedName: string) => meRepository.createInvitation(invitedName),
    toSyncEntry: (invitedName) => ({ action: 'addInvitation', args: [invitedName] }),
    optimistic: (invitedName, qc) => {
      const user = useAuthStore.getState().user
      if (!user?.memberId) return
      const invitation: MyInvitation = {
        id: `temp-inv-${Date.now()}`,
        memberId: user.memberId,
        careGroupId: user.careGroupId,
        invitedName,
        date: new Date().toISOString().slice(0, 10),
      }
      const current = qc.getQueryData<MyInvitation[]>(queryKeys.me.invitations()) ?? []
      qc.setQueryData(queryKeys.me.invitations(), [invitation, ...current])
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.invitations() })
      void queryClient.invalidateQueries({ queryKey: queryKeys.me.journey() })
    },
  })
}

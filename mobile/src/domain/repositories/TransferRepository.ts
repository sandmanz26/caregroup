import type { TransferRequest, TransferStatus } from '../types'

export interface CreateTransferInput {
  memberId: string
  toGroupId: string
  reason: string
}

export interface TransferRepository {
  listTransfers(status?: TransferStatus): Promise<TransferRequest[]>
  listMyTransfers(): Promise<TransferRequest[]>
  createTransfer(input: CreateTransferInput): Promise<TransferRequest>
  resolveTransfer(id: string, approve: boolean): Promise<TransferRequest>
}

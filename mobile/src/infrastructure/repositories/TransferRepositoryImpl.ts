import type { CreateTransferInput, TransferRepository } from '@/domain/repositories/TransferRepository'
import type { TransferStatus } from '@/domain/types'
import { apiClient } from '@/infrastructure/api/client'
import {
  createTransferRequestSchema,
  resolveTransferRequestSchema,
  transferListSchema,
  transferSchema,
} from '@/infrastructure/api/dto/transfer'
import { parseApiInput, parseApiResponse } from '@/infrastructure/api/errors'
import { toTransferRequest } from '@/infrastructure/api/mappers/moduleMapper'

export const transferRepository: TransferRepository = {
  async listTransfers(status?: TransferStatus) {
    const response = await apiClient.get('/transfer-requests', { params: status ? { status } : {} })
    const data = parseApiResponse(transferListSchema, response.data)
    return data.map(toTransferRequest)
  },

  async listMyTransfers() {
    const response = await apiClient.get('/transfer-requests/me')
    const data = parseApiResponse(transferListSchema, response.data)
    return data.map(toTransferRequest)
  },

  async createTransfer(input: CreateTransferInput) {
    const payload = parseApiInput(createTransferRequestSchema, input)
    const response = await apiClient.post('/transfer-requests', payload)
    const data = parseApiResponse(transferSchema, response.data)
    return toTransferRequest(data)
  },

  async resolveTransfer(id: string, approve: boolean) {
    const payload = parseApiInput(resolveTransferRequestSchema, { approve })
    const response = await apiClient.patch(`/transfer-requests/${encodeURIComponent(id)}`, payload)
    const data = parseApiResponse(transferSchema, response.data)
    return toTransferRequest(data)
  },
}

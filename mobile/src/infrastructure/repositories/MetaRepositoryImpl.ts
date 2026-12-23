import type { AppMeta } from '@/domain/entities/meta'
import type { MetaRepository } from '@/domain/repositories/MetaRepository'
import { apiClient } from '@/infrastructure/api/client'
import { appMetaSchema } from '@/infrastructure/api/dto/meta'
import { parseApiResponse } from '@/infrastructure/api/errors'
import { toAppMeta } from '@/infrastructure/api/mappers/metaMapper'

export const metaRepository: MetaRepository = {
  async getMeta(): Promise<AppMeta> {
    const response = await apiClient.get('/meta')
    const data = parseApiResponse(appMetaSchema, response.data)
    return toAppMeta(data)
  },
}

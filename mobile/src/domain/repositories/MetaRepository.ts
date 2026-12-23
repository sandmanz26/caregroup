import type { AppMeta } from '../entities/meta'

export interface MetaRepository {
  getMeta(): Promise<AppMeta>
}

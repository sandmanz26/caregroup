import type { Materi } from '../types'

export interface CreateMateriInput {
  week: string
  title: string
  verse: string
  summary: string
  questions: string[]
}

export interface MateriRepository {
  listMateri(): Promise<Materi[]>
  createMateri(input: CreateMateriInput): Promise<Materi>
}

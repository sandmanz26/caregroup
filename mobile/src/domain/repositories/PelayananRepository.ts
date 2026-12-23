import type { PelayananCheckin, ServiceRecapRole } from '../types'

export interface CreatePelayananCheckinInput {
  roleName: string
  date?: string
  note?: string
}

export interface PelayananRepository {
  myCheckins(): Promise<PelayananCheckin[]>
  createCheckin(input: CreatePelayananCheckinInput): Promise<PelayananCheckin>
  listCheckins(): Promise<PelayananCheckin[]>
  recap(): Promise<ServiceRecapRole[]>
}

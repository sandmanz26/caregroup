import type {
  PelayananCheckin,
  ServiceApplication,
  ServiceRecapRole,
  TransferRequest,
} from '@/domain/types'
import type { PelayananCheckinDto } from '../dto/pelayanan'
import type { ServiceApplicationDto } from '../dto/serviceApplication'
import type { TransferDto } from '../dto/transfer'

export function toTransferRequest(dto: TransferDto): TransferRequest {
  return {
    id: dto.id,
    memberId: dto.memberId,
    memberName: dto.memberName,
    fromGroupId: dto.fromGroupId,
    fromGroupName: dto.fromGroupName,
    toGroupId: dto.toGroupId,
    toGroupName: dto.toGroupName,
    reason: dto.reason,
    requestedBy: dto.requestedBy,
    date: dto.date,
    status: dto.status,
  }
}

export function toServiceApplication(dto: ServiceApplicationDto): ServiceApplication {
  return {
    id: dto.id,
    memberId: dto.memberId ?? null,
    memberName: dto.memberName,
    careGroupId: dto.careGroupId,
    careGroupName: dto.careGroupName,
    roleId: dto.roleId,
    roleName: dto.roleName,
    reason: dto.reason,
    availability: dto.availability,
    date: dto.date,
    reviewed: dto.reviewed,
  }
}

export function toPelayananCheckin(dto: PelayananCheckinDto): PelayananCheckin {
  return {
    id: dto.id,
    memberId: dto.memberId,
    memberName: dto.memberName,
    careGroupId: dto.careGroupId,
    careGroupName: dto.careGroupName,
    roleName: dto.roleName,
    date: dto.date,
    ...(dto.note ? { note: dto.note } : {}),
  }
}

export function toServiceRecapRole(dto: {
  roleName: string
  memberCount: number
  totalCheckins: number
  members: { memberId: string | null; name: string; careGroupName: string; count: number; last: string }[]
}): ServiceRecapRole {
  return {
    roleName: dto.roleName,
    memberCount: dto.memberCount,
    totalCheckins: dto.totalCheckins,
    members: dto.members,
  }
}

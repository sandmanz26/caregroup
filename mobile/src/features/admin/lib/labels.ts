import type { MemberRole, Role, TransferStatus } from '@/domain/types';
import type { Tone } from '@/ui';

export function memberRoleTone(role: MemberRole): Tone {
  if (role === 'Leader' || role === 'Kandidat Leader') return 'blue';
  if (role === 'Calon Leader') return 'orange';
  if (role === 'Pengurus CG') return 'green';
  return 'ink';
}

export function accountRoleTone(role: Role): Tone {
  if (role === 'super_admin') return 'blue';
  if (role === 'admin') return 'green';
  if (role === 'coach') return 'orange';
  return 'ink';
}

export const TRANSFER_TONE: Record<TransferStatus, Tone> = { menunggu: 'orange', dipindahkan: 'green', ditolak: 'ink' };

export const TRANSFER_LABEL: Record<TransferStatus, string> = { menunggu: 'Menunggu Admin', dipindahkan: 'dipindahkan', ditolak: 'ditolak' };

export const MEETING_DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'] as const;

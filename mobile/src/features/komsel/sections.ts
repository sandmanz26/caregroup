import { BookOpen, CalendarCheck, ClipboardList, Info, TrendingUp, Users } from 'lucide-react-native';
import type { CapacityColor, MemberRole } from '@/domain/types';
import type { AttendanceBadgeColor } from '@/domain/logic';
import type { LucideIcon, Tone } from '@/ui';

export type SectionId = 'info' | 'jobdesk' | 'anggota' | 'kehadiran' | 'pertumbuhan' | 'materi';

/** Dulu berupa tab; kini ikon yang membuka penjelasan lengkap (revisi v3). */
export const SECTIONS: { id: SectionId; label: string; icon: LucideIcon; tone: Tone }[] = [
  { id: 'info', label: 'Info Umum', icon: Info, tone: 'teal' },
  { id: 'jobdesk', label: 'Jobdesk Peran', icon: ClipboardList, tone: 'purple' },
  { id: 'anggota', label: 'Anggota', icon: Users, tone: 'blue' },
  { id: 'kehadiran', label: 'Kehadiran', icon: CalendarCheck, tone: 'green' },
  { id: 'pertumbuhan', label: 'Pertumbuhanku', icon: TrendingUp, tone: 'orange' },
  { id: 'materi', label: 'Materi', icon: BookOpen, tone: 'magenta' },
];

export function parseSection(value: string | string[] | undefined): SectionId | null {
  const v = Array.isArray(value) ? value[0] : value;
  return SECTIONS.find((s) => s.id === v)?.id ?? null;
}

export function roleTone(role: MemberRole): Tone {
  if (role === 'Leader' || role === 'Kandidat Leader') return 'blue';
  if (role === 'Calon Leader') return 'orange';
  if (role === 'Pengurus CG') return 'green';
  return 'ink';
}

export function capacityTone(color: CapacityColor): Tone {
  return color === 'coklat' ? 'coklat' : color === 'merah' ? 'red' : 'green';
}

export function attendanceTone(color: AttendanceBadgeColor): Tone {
  return color === 'coklat' ? 'coklat' : 'green';
}

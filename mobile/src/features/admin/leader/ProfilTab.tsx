import { defaultPengurusJobdesk } from '@/domain/data/seed';
import type { CareGroup } from '@/domain/types';
import { useApp } from '@/store';
import { Stack } from '../components/FormCard';
import { SaveTextCard } from '../components/SaveTextCard';

/** Jobdesk Pengurus CG: only the Leader edits; shown to all members in Program CG → Jobdesk Peran. */
export function ProfilTab({ group }: { group: CareGroup }) {
  const { setCgDescription, setPengurusJobdesk } = useApp();
  return (
    <Stack>
      <SaveTextCard
        title="Deskripsi Care Group"
        description="Ceritakan singkat tentang CG-mu — tampil di halaman Program CG untuk anggota dan siapa pun yang melihat profil CG ini."
        fieldLabel="Deskripsi Care Group"
        initial={group.description || ''}
        placeholder="Contoh: Kami adalah CG yang fokus bertumbuh bersama lewat sharing dan doa tiap minggu..."
        onSave={(v) => setCgDescription(group.id, v)}
      />
      <SaveTextCard
        title="Jobdesk Pengurus CG"
        description="Satu butir per baris. Tampil untuk semua anggota di Program CG → Jobdesk Peran."
        fieldLabel="Jobdesk Pengurus CG"
        initial={(group.pengurusJobdesk ?? defaultPengurusJobdesk).join('\n')}
        onSave={(v) => setPengurusJobdesk(group.id, v)}
      />
    </Stack>
  );
}

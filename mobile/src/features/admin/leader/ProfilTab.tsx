import { useSetCgDescriptionMutation, useSetJobdeskMutation } from '@/application/care-group/mutations';
import { useMetaQuery } from '@/application/meta/queries';
import type { CareGroup } from '@/domain/types';
import { Stack } from '../components/FormCard';
import { SaveTextCard } from '../components/SaveTextCard';

/** Jobdesk Pengurus CG: only the Leader edits; shown to all members in Program CG → Jobdesk Peran. */
export function ProfilTab({ group }: { group: CareGroup }) {
  const { data: meta } = useMetaQuery();
  const setDescription = useSetCgDescriptionMutation();
  const setJobdesk = useSetJobdeskMutation();

  return (
    <Stack>
      <SaveTextCard
        title="Deskripsi Care Group"
        description="Ceritakan singkat tentang CG-mu — tampil di halaman Program CG untuk anggota dan siapa pun yang melihat profil CG ini."
        fieldLabel="Deskripsi Care Group"
        initial={group.description || ''}
        placeholder="Contoh: Kami adalah CG yang fokus bertumbuh bersama lewat sharing dan doa tiap minggu..."
        onSave={async (value) => {
          await setDescription.mutateAsync({ groupId: group.id, description: value });
        }}
      />
      <SaveTextCard
        title="Jobdesk Pengurus CG"
        description="Satu butir per baris. Tampil untuk semua anggota di Program CG → Jobdesk Peran."
        fieldLabel="Jobdesk Pengurus CG"
        initial={(group.pengurusJobdesk ?? meta?.defaultPengurusJobdesk ?? []).join('\n')}
        onSave={async (value) => {
          const items = value.split('\n').map((line) => line.trim()).filter(Boolean);
          await setJobdesk.mutateAsync({ groupId: group.id, items });
        }}
      />
    </Stack>
  );
}

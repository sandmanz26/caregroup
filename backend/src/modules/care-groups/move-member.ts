import type { DbClient } from '../../infra/prisma.js'
import { BadRequestError, NotFoundError } from '../../lib/errors.js'

/**
 * Moves a CG member from one Care Group to another inside the caller's transaction.
 *
 * Business rules:
 * - the member record moves and its role resets to "Anggota";
 * - any linked login account moves with the member;
 * - if the member was the group's Leader, the group's leader slot is cleared;
 * - any linked `admin` account (co-leader / candidate leader) is downgraded to `jemaat`, because
 *   leadership is scoped to a Care Group.
 */
export async function moveMemberTx(
  db: DbClient,
  input: { memberId: string; fromGroupId: string; toGroupId: string },
) {
  if (input.fromGroupId === input.toGroupId) {
    throw new BadRequestError('Care Group tujuan harus berbeda.', 'SAME_CARE_GROUP')
  }

  const [fromGroup, toGroup, member] = await Promise.all([
    db.careGroup.findUnique({ where: { id: input.fromGroupId }, select: { id: true, leaderMemberId: true } }),
    db.careGroup.findUnique({ where: { id: input.toGroupId }, select: { id: true } }),
    db.member.findFirst({ where: { id: input.memberId, careGroupId: input.fromGroupId } }),
  ])
  if (!fromGroup) throw new NotFoundError('Care Group asal tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
  if (!toGroup) throw new NotFoundError('Care Group tujuan tidak ditemukan.', 'CARE_GROUP_NOT_FOUND')
  if (!member) throw new NotFoundError('Anggota tidak ditemukan di Care Group asal.', 'MEMBER_NOT_FOUND')

  if (fromGroup.leaderMemberId === member.id) {
    await db.careGroup.update({ where: { id: fromGroup.id }, data: { leaderMemberId: null } })
  }

  const moved = await db.member.update({
    where: { id: member.id },
    data: { careGroupId: input.toGroupId, role: 'Anggota' },
  })

  // Keep linked login accounts in sync with the new Care Group.
  await db.user.updateMany({
    where: { memberId: member.id, role: 'admin' },
    data: { careGroupId: input.toGroupId, role: 'jemaat' },
  })
  await db.user.updateMany({
    where: { memberId: member.id, role: { not: 'admin' } },
    data: { careGroupId: input.toGroupId },
  })

  return moved
}

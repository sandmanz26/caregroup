import { prisma, type DbClient } from '../../infra/prisma.js'

const GLOBAL_REVISION_ID = 'global'

/** Current global revision used as the opaque sync cursor. */
export async function getSyncRevision(db: DbClient = prisma): Promise<number> {
  const row = await db.syncRevision.upsert({
    where: { id: GLOBAL_REVISION_ID },
    create: { id: GLOBAL_REVISION_ID, revision: 0 },
    update: {},
  })
  return row.revision
}

/** Advances the cursor after any committed server mutation. */
export async function bumpSyncRevision(db: DbClient = prisma): Promise<number> {
  const row = await db.syncRevision.upsert({
    where: { id: GLOBAL_REVISION_ID },
    create: { id: GLOBAL_REVISION_ID, revision: 1 },
    update: { revision: { increment: 1 } },
  })
  return row.revision
}

import { buildApp } from './app.js'
import { env } from './env.js'
import { prisma } from './infra/prisma.js'

const app = await buildApp()

async function shutdown(signal: string): Promise<void> {
  app.log.info(`${signal} diterima, menutup server…`)
  try {
    await app.close()
    await prisma.$disconnect()
    process.exit(0)
  } catch (error) {
    app.log.error({ err: error }, 'Gagal menutup server dengan bersih')
    process.exit(1)
  }
}

process.on('SIGINT', () => void shutdown('SIGINT'))
process.on('SIGTERM', () => void shutdown('SIGTERM'))

try {
  await app.listen({ port: env.PORT, host: env.HOST })
} catch (error) {
  app.log.error({ err: error }, 'Server gagal dimulai')
  await prisma.$disconnect().catch(() => undefined)
  process.exit(1)
}

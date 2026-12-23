/**
 * PM2 config — Shema Care Group backend (Fastify + Prisma).
 *
 * Pakai dari folder backend di VPS:
 *   pm2 start ecosystem.config.cjs
 *   pm2 logs shema-backend
 *   pm2 restart shema-backend --update-env
 *   pm2 save
 *
 * Catatan:
 * - `cwd` WAJIB folder backend agar `dotenv/config` memuat `backend/.env`
 *   dan path relatif (mis. UPLOAD_DIR=uploads) mengarah ke tempat yang benar.
 * - Jalankan `npm run build` sebelum start/restart (script menjalankan dist/server.js).
 * - `instances: 1` + `fork`: rate-limit Fastify disimpan di memori per proses.
 */
module.exports = {
  apps: [
    {
      name: 'shema-backend',
      cwd: '/home/daniel/caregroup/backend',
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '400M',
      time: true,
      kill_timeout: 5000, // server.ts sudah menangani SIGTERM untuk graceful shutdown
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
}

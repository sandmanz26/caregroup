import type { Announcement, DateString, DomainState, NotificationItem, User } from '../types'
import { latestIncompleteMeeting } from './attendance'
import { daysUntilBirthday, formatShortDate, TODAY } from './date'

type NotificationState = Pick<
  DomainState,
  | 'careGroups'
  | 'renunganList'
  | 'bibleReadingCheckins'
  | 'serviceApplications'
  | 'pendingRegistrations'
  | 'transferRequests'
  | 'events'
> & { announcements?: readonly Announcement[] }

/** Notifications are derived from existing data — there is no "read" state. */
export function buildNotifications(state: NotificationState, user: User, todayStr: DateString = TODAY): NotificationItem[] {
  const myCareGroup = state.careGroups.find((group) => group.id === user.careGroupId) ?? null
  const items: NotificationItem[] = []

  if (user.role !== 'super_admin') {
    const today = state.renunganList[0]
    const done = today && state.bibleReadingCheckins.some((c) => c.userId === user.id && c.date === today.date)
    if (today && !done) {
      items.push({ id: 'tf', title: 'Temu Firman hari ini belum selesai', sub: `${today.title} · ${today.verse}`, href: '/temu-firman' })
    }
  }

  if (myCareGroup) {
    const next = myCareGroup.meetings.filter((m) => m.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date))[0]
    if (next) {
      items.push({
        id: 'mt',
        title: `Pertemuan CG: ${next.topic}`,
        sub: `${formatShortDate(next.date)}, ${myCareGroup.meetingTime} · ${myCareGroup.meetingLocation}`,
        href: '/komsel',
      })
    }
    myCareGroup.members
      .filter((m) => m.birthDate && m.id !== user.memberId)
      .map((m) => ({ m, d: daysUntilBirthday(m.birthDate as string, todayStr) }))
      .filter(({ d }) => d <= 7)
      .forEach(({ m, d }) =>
        items.push({
          id: `bd-${m.id}`,
          title: `${m.name} berulang tahun ${d === 0 ? 'hari ini' : `${d} hari lagi`}`,
          sub: 'Sampaikan ucapan di Care Group',
          href: '/komsel',
        }),
      )
  }

  if (user.role === 'admin' && myCareGroup) {
    const incomplete = latestIncompleteMeeting(myCareGroup, todayStr)
    if (incomplete) {
      items.unshift({
        id: 'att',
        title: 'Kehadiran belum lengkap',
        sub: `${incomplete.topic} (${formatShortDate(incomplete.date)}) — ${Object.keys(incomplete.attendance).length} dari ${myCareGroup.members.length} anggota`,
        href: '/admin?tab=kehadiran',
      })
    }
    const newApps = state.serviceApplications.filter((a) => a.careGroupId === myCareGroup.id && !a.reviewed).length
    if (newApps) {
      items.push({ id: 'apps', title: `${newApps} pengajuan pelayanan baru`, sub: 'Tinjau di tab Pengajuan Pelayanan', href: '/admin?tab=pengajuan' })
    }
    state.transferRequests
      .filter((r) => r.fromGroupId === myCareGroup.id && r.status !== 'menunggu')
      .forEach((r) =>
        items.push({ id: `trl-${r.id}`, title: `Permintaan pindah ${r.memberName}: ${r.status}`, sub: `Ke ${r.toGroupName}`, href: '/admin' }),
      )
  }

  if (user.role === 'jemaat') {
    state.transferRequests
      .filter((r) => r.memberId === user.memberId)
      .forEach((r) =>
        items.push({
          id: `tr-${r.id}`,
          title: r.status === 'menunggu' ? 'Permintaan pindah CG-mu sedang diproses Admin' : `Permintaan pindah CG-mu ${r.status}`,
          sub: `Ke ${r.toGroupName}`,
        }),
      )
  }

  if (user.role === 'super_admin') {
    if (state.pendingRegistrations.length) {
      items.push({
        id: 'reg',
        title: `${state.pendingRegistrations.length} pendaftar baru menunggu persetujuan`,
        sub: state.pendingRegistrations.map((p) => p.name).join(', '),
        href: '/admin?tab=user',
      })
    }
    const waiting = state.transferRequests.filter((r) => r.status === 'menunggu')
    if (waiting.length) {
      items.push({
        id: 'trq',
        title: `${waiting.length} permintaan pindah CG dari Leader`,
        sub: waiting.map((r) => `${r.memberName} → ${r.toGroupName}`).join('; '),
        href: '/admin?tab=peserta',
      })
    }
    const apps = state.serviceApplications.filter((a) => !a.reviewed).length
    if (apps) items.push({ id: 'apps', title: `${apps} pengajuan pelayanan belum ditinjau`, sub: 'Dari semua Care Group', href: '/admin?tab=pengajuan' })
  }

  if (user.role === 'coach') {
    state.events
      .filter((e) => e.category === 'Coaching' && e.date >= todayStr)
      .slice(0, 2)
      .forEach((e) => items.push({ id: `ev-${e.id}`, title: e.title, sub: `${formatShortDate(e.date)}, ${e.time} · ${e.location}`, href: '/jadwal' }))
    const mine = state.careGroups.filter((g) => g.coachId === user.id).length
    if (mine) items.push({ id: 'cg', title: `Kamu membina ${mine} Care Group`, sub: 'Buka Panel Pembinaan', href: '/admin' })
  }

  const announcementList = state.announcements ?? []
  const a = announcementList[0]
  if (a) items.push({ id: 'ann', title: `Pengumuman: ${a.title}`, sub: formatShortDate(a.date) })

  return items
}

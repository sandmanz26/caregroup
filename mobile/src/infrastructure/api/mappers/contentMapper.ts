import type { Announcement, Event, Materi } from '@/domain/types'
import type { AnnouncementDto } from '../dto/announcement'
import type { EventDto } from '../dto/event'
import type { MateriDto } from '../dto/materi'
import type { PrayerDto } from '../dto/prayer'
import type { RenunganCommentDto, RenunganDto } from '../dto/renungan'

export function toEvent(dto: EventDto): Event {
  return {
    id: dto.id,
    date: dto.date,
    time: dto.time,
    title: dto.title,
    category: dto.category,
    location: dto.location,
    ...(dto.note ? { note: dto.note } : {}),
    ...(dto.milestoneId ? { milestoneId: dto.milestoneId } : {}),
  }
}

export function toAnnouncement(dto: AnnouncementDto): Announcement {
  return {
    id: dto.id,
    date: dto.date,
    title: dto.title,
    body: dto.body,
    images: dto.images.map((image) => ({
      id: image.id,
      caption: image.caption,
      ...(image.url ? { url: image.url } : {}),
    })),
  }
}

export function toMateri(dto: MateriDto): Materi {
  return {
    id: dto.id,
    week: dto.week,
    title: dto.title,
    verse: dto.verse,
    summary: dto.summary,
    questions: dto.questions,
  }
}

export function toRenungan(dto: RenunganDto) {
  return {
    id: dto.id,
    date: dto.date,
    title: dto.title,
    verse: dto.verse,
    verseText: dto.verseText,
    image: { caption: dto.image.caption, ...(dto.image.url ? { url: dto.image.url } : {}) },
    text: dto.text,
    audioLabel: dto.audioLabel,
    prayerGuide: dto.prayerGuide,
    likes: dto.likes,
    comments: dto.comments.map(toRenunganComment),
    likedByMe: dto.likedByMe,
    read: dto.read,
  }
}

export function toRenunganComment(dto: RenunganCommentDto) {
  return {
    id: dto.id,
    userId: dto.userId,
    memberName: dto.memberName,
    text: dto.text,
    date: dto.date,
  }
}

export function toPrayer(dto: PrayerDto) {
  return {
    id: dto.id,
    name: dto.name,
    text: dto.text,
    category: dto.category,
    prayedCount: dto.prayedCount,
    date: dto.date,
    careGroupId: dto.careGroupId,
    isAnonymous: dto.isAnonymous,
    prayedByMe: dto.prayedByMe,
  }
}

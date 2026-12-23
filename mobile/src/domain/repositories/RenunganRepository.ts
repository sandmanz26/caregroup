import type { Comment, Renungan } from '../types'

export interface RenunganCheckinResult {
  date: string
  alreadyDone: boolean
}

export interface RenunganLikeResult {
  liked: boolean
  likes: number
}

export interface RenunganRepository {
  listRenungan(): Promise<Renungan[]>
  getDetail(id: string): Promise<Renungan>
  toggleLike(id: string): Promise<RenunganLikeResult>
  addComment(id: string, text: string): Promise<Comment>
  checkin(id: string): Promise<RenunganCheckinResult>
}

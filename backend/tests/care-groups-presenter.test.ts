import { describe, expect, it } from 'vitest'
import { toMemberDto } from '../src/modules/care-groups/care-groups.presenter.js'

const member = {
  id: 'm1',
  name: 'Andra Wijaya',
  initials: 'AW',
  role: 'Leader',
  phone: '0812-3456-7890',
  address: 'Jl. Gejayan No. 12',
  university: '-',
  birthDate: '08-20',
}

describe('toMemberDto contact visibility', () => {
  it('hides all contact fields from other members', () => {
    const dto = toMemberDto(member, { includeContact: false }) as Record<string, unknown>
    expect(dto.phone).toBeUndefined()
    expect(dto.address).toBeUndefined()
    expect(dto.university).toBeUndefined()
    expect(dto.birthDate).toBe('08-20')
  })

  it('exposes only phone for the Leader when viewed by a member', () => {
    const dto = toMemberDto(member, { includeContact: true, phoneOnly: true }) as Record<string, unknown>
    expect(dto.phone).toBe('0812-3456-7890')
    expect(dto.address).toBeUndefined()
    expect(dto.university).toBeUndefined()
  })

  it('exposes full contact to staff', () => {
    const dto = toMemberDto(member, { includeContact: true }) as Record<string, unknown>
    expect(dto.phone).toBe('0812-3456-7890')
    expect(dto.address).toBe('Jl. Gejayan No. 12')
    expect(dto.university).toBe('-')
  })
})

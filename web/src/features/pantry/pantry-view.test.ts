import { describe, expect, it } from 'vitest'
import type { PantryItem } from '@/lib/domain/types'
import { pantryItem, rice } from '@/test/fixtures'
import { buildGroups, readFilters } from './pantry-view'

const view = (items: PantryItem[], query = '') =>
  buildGroups(items, [rice], readFilters(new URLSearchParams(query))).flatMap(
    (group) => group.items.map((item) => item.name),
  )

describe('sorting', () => {
  // Every order below is different, so no sort can pass for another.
  const items = [
    pantryItem({ name: 'Butter', expiresOn: '2027-01-03', addedOn: '2026-12-20' }),
    pantryItem({ name: 'Cream', expiresOn: '2027-01-01', addedOn: '2026-12-21' }),
    pantryItem({ name: 'Apples', expiresOn: '2027-01-02', addedOn: '2026-12-19' }),
  ]

  it('puts the soonest expiry first by default', () => {
    expect(view(items)).toEqual(['Cream', 'Apples', 'Butter'])
    expect(view(items, 'sort=unknown')).toEqual(['Cream', 'Apples', 'Butter'])
  })

  it('sorts by name', () => {
    expect(view(items, 'sort=name')).toEqual(['Apples', 'Butter', 'Cream'])
  })

  it('sorts by date added, newest first', () => {
    expect(view(items, 'sort=recent')).toEqual(['Cream', 'Butter', 'Apples'])
  })

  it('orders items added on the same day by their latest change', () => {
    const [older, newer] = [
      pantryItem({ name: 'Older', clientModifiedAt: '2026-12-21T08:00:00.000Z' }),
      pantryItem({ name: 'Newer', clientModifiedAt: '2026-12-21T09:00:00.000Z' }),
    ]
    expect(view([older, newer], 'sort=recent')).toEqual(['Newer', 'Older'])
  })
})

describe('filtering', () => {
  const unlinked = { catalogItemId: null }
  const items = [
    pantryItem({ ...unlinked, name: 'Crème fraîche' }),
    pantryItem({ ...unlinked, name: 'Spinach', category: 'VEGETABLES' }),
    pantryItem({ ...unlinked, name: 'UHT cream', location: 'PANTRY' }),
    pantryItem({
      name: 'Daily staple',
      category: 'GRAINS_PULSES',
      location: 'PANTRY',
      catalogItemId: 'rice',
    }),
  ]

  it.each([
    ['', ['Crème fraîche', 'Spinach', 'Daily staple', 'UHT cream']],
    ['loc=fridge', ['Crème fraîche', 'Spinach']],
    ['cat=dairy', ['Crème fraîche', 'UHT cream']],
    ['cat=dairy,vegetables', ['Crème fraîche', 'Spinach', 'UHT cream']],
    ['q=CREME', ['Crème fraîche']],
    ['q=chawal', ['Daily staple']],
    ['q=cre&loc=pantry&cat=dairy', ['UHT cream']],
    ['q=cre&loc=freezer', []],
    ['loc=cellar&cat=cheese', ['Crème fraîche', 'Spinach', 'Daily staple', 'UHT cream']],
  ])('%j keeps %j', (query, expected) => {
    expect(view(items, query)).toEqual(expected)
  })
})

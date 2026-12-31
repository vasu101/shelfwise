import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { milk, rice } from '@/test/fixtures'
import { today, useToday } from './dates'
import { suggestExpiry } from './expiry'
import { getFreshness } from './freshness'
import { currencySymbol, formatMinorForInput, parseMinor } from './money'
import { containsPhrase, normalize } from './text'

const TODAY = '2026-12-21'

describe('getFreshness', () => {
  it.each([
    ['2026-12-18', 'expired', 'Expired 3 days ago'],
    ['2026-12-20', 'expired', 'Expired 1 day ago'],
    ['2026-12-21', 'today', 'Today'],
    ['2026-12-22', 'soon', 'Tomorrow'],
    ['2026-12-24', 'soon', '3 days'],
    ['2026-12-25', 'fresh', '4 days'],
  ])('expiry %s is %s', (expiresOn, state, label) => {
    expect(
      getFreshness({ addedOn: '2026-12-10', expiresOn }, 3, TODAY),
    ).toMatchObject({ state, label })
  })

  it('uses the lead days it is given', () => {
    const item = { addedOn: '2026-12-10', expiresOn: '2026-12-26' }
    expect(getFreshness(item, 5, TODAY).state).toBe('soon')
    expect(getFreshness(item, 4, TODAY).state).toBe('fresh')
  })

  it('reports the share of shelf life left, clamped to 0–1', () => {
    const remaining = (addedOn: string, expiresOn: string) =>
      getFreshness({ addedOn, expiresOn }, 3, TODAY).remaining
    expect(remaining('2026-12-16', '2026-12-26')).toBe(0.5)
    expect(remaining('2026-12-10', '2026-12-15')).toBe(0)
    expect(remaining('2026-12-22', '2026-12-26')).toBe(1)
    expect(remaining('2026-12-21', '2026-12-21')).toBe(0)
  })
})

describe('today', () => {
  it('uses the local date on both sides of midnight', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 21, 23, 59, 59))
    expect(today()).toBe('2026-12-21')
    vi.setSystemTime(new Date(2026, 11, 22, 0, 0, 0))
    expect(today()).toBe('2026-12-22')
  })

  it('useToday catches up when the app regains focus', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 21, 12))
    const { result } = renderHook(useToday)
    vi.setSystemTime(new Date(2026, 11, 23, 12))
    act(() => void window.dispatchEvent(new Event('focus')))
    expect(result.current).toBe('2026-12-23')
  })

  it('useToday rolls over at local midnight', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 21, 23, 59, 58))
    const { result } = renderHook(useToday)
    expect(result.current).toBe('2026-12-21')
    act(() => vi.advanceTimersByTime(3000))
    expect(result.current).toBe('2026-12-22')
  })
})

describe('suggestExpiry', () => {
  it('uses the days for the chosen location', () => {
    expect(suggestExpiry(milk, 'FREEZER', TODAY)).toEqual({
      expiresOn: '2027-03-21',
      days: 90,
      basis: 'FREEZER',
    })
  })

  it("falls back to the item's default location", () => {
    expect(suggestExpiry(milk, 'PANTRY', TODAY)).toEqual({
      expiresOn: '2026-12-26',
      days: 5,
      basis: 'FRIDGE',
    })
    expect(suggestExpiry(rice, 'FRIDGE', TODAY).days).toBe(365)
  })

  it('uses 7 days without guidance', () => {
    expect(suggestExpiry(null, 'FRIDGE', TODAY)).toEqual({
      expiresOn: '2026-12-28',
      days: 7,
      basis: null,
    })
  })
})

describe('money', () => {
  it('converts between typed amounts and minor units', () => {
    expect(parseMinor('68', 'INR')).toBe(6800)
    expect(parseMinor('68.5', 'INR')).toBe(6850)
    expect(parseMinor('0.29', 'INR')).toBe(29)
    expect(parseMinor('300', 'JPY')).toBe(300)
    expect(formatMinorForInput(6850, 'INR')).toBe('68.50')
    expect(currencySymbol('INR')).toBe('₹')
  })

  it.each(['-1', 'abc', '1.234', '1,5', '1e3'])('rejects %s', (text) => {
    expect(parseMinor(text, 'INR')).toBeNaN()
  })
})

it('normalize ignores case and accents', () => {
  expect(normalize('  Crème Brûlée ')).toBe('creme brulee')
})

it.each([
  ['Milk 2%', 'milk', true],
  ['Amul toned milk', 'Toned Milk', true],
  ['Buttermilk', 'milk', false],
  ['Jamun', 'jam', false],
  ['Mil', 'milk', false],
])('containsPhrase(%j, %j) is %j', (text, phrase, expected) => {
  expect(containsPhrase(text, phrase)).toBe(expected)
})

import { daysBetween } from './dates'
import type { IsoDate } from './types'

export type FreshnessState = 'fresh' | 'soon' | 'today' | 'expired'

export type Freshness = {
  daysLeft: number
  state: FreshnessState
  label: string
  /** Share of the shelf life that remains, 0 to 1. */
  remaining: number
}

function stateFor(daysLeft: number, leadDays: number): FreshnessState {
  if (daysLeft < 0) return 'expired'
  if (daysLeft === 0) return 'today'
  return daysLeft <= leadDays ? 'soon' : 'fresh'
}

function labelFor(daysLeft: number): string {
  if (daysLeft === 0) return 'Today'
  if (daysLeft === 1) return 'Tomorrow'
  if (daysLeft > 1) return `${daysLeft} days`
  return `Expired ${-daysLeft} ${daysLeft === -1 ? 'day' : 'days'} ago`
}

/** docs/03 §3.3. */
export function getFreshness(
  item: { addedOn: IsoDate; expiresOn: IsoDate },
  leadDays: number,
  today: IsoDate,
): Freshness {
  const daysLeft = daysBetween(today, item.expiresOn)
  const shelfLife = daysBetween(item.addedOn, item.expiresOn)
  return {
    daysLeft,
    state: stateFor(daysLeft, leadDays),
    label: labelFor(daysLeft),
    remaining:
      shelfLife > 0 ? Math.min(1, Math.max(0, daysLeft / shelfLife)) : 0,
  }
}

import { addDays } from './dates'
import type { CatalogItem, IsoDate, Location } from './types'

export const FALLBACK_DAYS = 7

export function shelfLifeDays(
  item: CatalogItem,
  location: Location,
): number | null {
  switch (location) {
    case 'FRIDGE':
      return item.fridgeDays
    case 'FREEZER':
      return item.freezerDays
    case 'PANTRY':
      return item.pantryDays
  }
}

export type ExpirySuggestion = {
  expiresOn: IsoDate
  days: number
  /** The location the guidance is for; null when there is no guidance. */
  basis: Location | null
}

/** Default expiry rule, docs/02 §5.4. The server applies the same rule. */
export function suggestExpiry(
  item: CatalogItem | null,
  location: Location,
  addedOn: IsoDate,
): ExpirySuggestion {
  if (item) {
    for (const basis of [location, item.defaultLocation]) {
      const days = shelfLifeDays(item, basis)
      if (days !== null) {
        return { expiresOn: addDays(addedOn, days), days, basis }
      }
    }
  }
  return {
    expiresOn: addDays(addedOn, FALLBACK_DAYS),
    days: FALLBACK_DAYS,
    basis: null,
  }
}

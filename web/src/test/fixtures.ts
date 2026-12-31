import type { CatalogItem, PantryItem } from '@/lib/domain/types'

export const milk: CatalogItem = {
  id: 'milk',
  name: 'Milk',
  aliases: ['doodh'],
  category: 'DAIRY',
  defaultLocation: 'FRIDGE',
  pantryDays: null,
  // Not 7, which is the default without a catalog item.
  fridgeDays: 5,
  freezerDays: 90,
  openedDays: 7,
  source: 'FOODKEEPER',
  sourceRef: '1',
}

export const rice: CatalogItem = {
  id: 'rice',
  name: 'Basmati rice',
  aliases: ['chawal'],
  category: 'GRAINS_PULSES',
  defaultLocation: 'PANTRY',
  pantryDays: 365,
  fridgeDays: null,
  freezerDays: null,
  openedDays: null,
  source: 'MANUAL',
  sourceRef: null,
}

export const pantryItem = (over: Partial<PantryItem> = {}): PantryItem => ({
  id: crypto.randomUUID(),
  name: 'Milk',
  category: 'DAIRY',
  location: 'FRIDGE',
  quantity: 1,
  initialQuantity: 1,
  unit: 'L',
  addedOn: '2026-12-21',
  expiresOn: '2026-12-28',
  openedOn: null,
  priceMinor: null,
  catalogItemId: 'milk',
  status: 'ACTIVE',
  resolvedOn: null,
  notes: null,
  clientModifiedAt: '2026-12-21T08:00:00.000Z',
  deleted: false,
  version: 0,
  ...over,
})

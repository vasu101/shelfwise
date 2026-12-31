// Enumerations and records from docs/02 §5.2, §6.1 and §7.

export const LOCATIONS = ['FRIDGE', 'FREEZER', 'PANTRY'] as const
export type Location = (typeof LOCATIONS)[number]

export const CATEGORIES = [
  'DAIRY',
  'FRUIT',
  'VEGETABLES',
  'MEAT_FISH',
  'BAKERY',
  'GRAINS_PULSES',
  'SNACKS',
  'BEVERAGES',
  'CONDIMENTS_SPICES',
  'FROZEN',
  'LEFTOVERS',
  'OTHER',
] as const
export type Category = (typeof CATEGORIES)[number]

export const UNITS = ['PCS', 'G', 'KG', 'ML', 'L', 'PACK'] as const
export type Unit = (typeof UNITS)[number]

export type ItemStatus = 'ACTIVE' | 'USED' | 'WASTED'

/** Calendar date, `YYYY-MM-DD`. */
export type IsoDate = string

export type CatalogItem = {
  id: string
  name: string
  aliases: string[]
  category: Category
  defaultLocation: Location
  pantryDays: number | null
  fridgeDays: number | null
  freezerDays: number | null
  openedDays: number | null
  source: 'FOODKEEPER' | 'MANUAL'
  sourceRef: string | null
}

/** The fields a client sends in a sync op. */
export type PantryItemPayload = {
  id: string
  name: string
  category: Category
  location: Location
  quantity: number
  initialQuantity: number
  unit: Unit
  addedOn: IsoDate
  expiresOn: IsoDate
  openedOn: IsoDate | null
  priceMinor: number | null
  catalogItemId: string | null
  status: ItemStatus
  resolvedOn: IsoDate | null
  notes: string | null
  clientModifiedAt: string
}

export type PantryItem = PantryItemPayload & {
  deleted: boolean
  /** Server change version; 0 if never synced. */
  version: number
}

export type ShoppingEntryPayload = {
  id: string
  name: string
  quantity: number | null
  unit: Unit | null
  checked: boolean
  catalogItemId: string | null
  createdAt: string
  clientModifiedAt: string
}

export type ShoppingEntry = ShoppingEntryPayload & {
  deleted: boolean
  version: number
}

export type Settings = {
  currency: string
  leadDays: number
  theme: 'SYSTEM' | 'LIGHT' | 'DARK'
}

export const DEFAULT_SETTINGS: Settings = {
  currency: 'INR',
  leadDays: 3,
  theme: 'SYSTEM',
}

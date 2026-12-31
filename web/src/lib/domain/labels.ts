import type { Category, Location, Unit } from './types'

export const LOCATION_LABELS: Record<Location, string> = {
  FRIDGE: 'Fridge',
  FREEZER: 'Freezer',
  PANTRY: 'Pantry',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  DAIRY: 'Dairy',
  FRUIT: 'Fruit',
  VEGETABLES: 'Vegetables',
  MEAT_FISH: 'Meat & fish',
  BAKERY: 'Bakery',
  GRAINS_PULSES: 'Grains & pulses',
  SNACKS: 'Snacks',
  BEVERAGES: 'Beverages',
  CONDIMENTS_SPICES: 'Condiments & spices',
  FROZEN: 'Frozen',
  LEFTOVERS: 'Leftovers',
  OTHER: 'Other',
}

export const UNIT_LABELS: Record<Unit, string> = {
  PCS: 'pcs',
  G: 'g',
  KG: 'kg',
  ML: 'ml',
  L: 'L',
  PACK: 'pack',
}

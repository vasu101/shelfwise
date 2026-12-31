import {
  Apple,
  Beef,
  Carrot,
  Cookie,
  Croissant,
  CupSoda,
  Milk,
  Package,
  Snowflake,
  Soup,
  UtensilsCrossed,
  Wheat,
} from 'lucide-react'
import type { Category } from '@/lib/domain/types'

const ICONS: Record<Category, typeof Milk> = {
  DAIRY: Milk,
  FRUIT: Apple,
  VEGETABLES: Carrot,
  MEAT_FISH: Beef,
  BAKERY: Croissant,
  GRAINS_PULSES: Wheat,
  SNACKS: Cookie,
  BEVERAGES: CupSoda,
  CONDIMENTS_SPICES: UtensilsCrossed,
  FROZEN: Snowflake,
  LEFTOVERS: Soup,
  OTHER: Package,
}

export function CategoryIcon({ category }: { category: Category }) {
  const Icon = ICONS[category]
  return <Icon aria-hidden="true" className="size-5" strokeWidth={1.8} />
}

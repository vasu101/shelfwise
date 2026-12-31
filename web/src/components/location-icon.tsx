import { Package, Refrigerator, Snowflake } from 'lucide-react'
import type { Location } from '@/lib/domain/types'

const ICONS: Record<Location, typeof Package> = {
  FRIDGE: Refrigerator,
  FREEZER: Snowflake,
  PANTRY: Package,
}

export function LocationIcon({ location }: { location: Location }) {
  const Icon = ICONS[location]
  return <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
}

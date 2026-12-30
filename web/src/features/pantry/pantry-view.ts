import { normalize } from '@/lib/domain/text'
import {
  CATEGORIES,
  LOCATIONS,
  type CatalogItem,
  type Category,
  type Location,
  type PantryItem,
} from '@/lib/domain/types'

export const SORTS = ['expiry', 'name', 'recent'] as const
export type Sort = (typeof SORTS)[number]

export type PantryFilters = {
  q: string
  location: Location | null
  categories: Category[]
  sort: Sort
}

const pickFrom = <T extends string>(options: readonly T[], value: string) =>
  options.find((option) => option.toLowerCase() === value.toLowerCase())

/** Reads filters from the URL, ignoring values it doesn't recognise. */
export function readFilters(params: URLSearchParams): PantryFilters {
  return {
    q: params.get('q') ?? '',
    location: pickFrom(LOCATIONS, params.get('loc') ?? '') ?? null,
    categories: (params.get('cat') ?? '')
      .split(',')
      .flatMap((value) => pickFrom(CATEGORIES, value) ?? []),
    sort: pickFrom(SORTS, params.get('sort') ?? '') ?? 'expiry',
  }
}

const COMPARE: Record<Sort, (a: PantryItem, b: PantryItem) => number> = {
  expiry: (a, b) =>
    a.expiresOn.localeCompare(b.expiresOn) || a.name.localeCompare(b.name),
  name: (a, b) => a.name.localeCompare(b.name),
  // There is no creation time in the record, so same-day items use the
  // latest change.
  recent: (a, b) =>
    b.addedOn.localeCompare(a.addedOn) ||
    b.clientModifiedAt.localeCompare(a.clientModifiedAt),
}

export type PantryGroup = { location: Location; items: PantryItem[] }

export function buildGroups(
  items: PantryItem[],
  catalog: CatalogItem[],
  { q, location, categories, sort }: PantryFilters,
): PantryGroup[] {
  const query = normalize(q)
  const aliases = new Map(catalog.map((entry) => [entry.id, entry.aliases]))

  const matches = (item: PantryItem) =>
    (!location || item.location === location) &&
    (categories.length === 0 || categories.includes(item.category)) &&
    [item.name, ...(aliases.get(item.catalogItemId ?? '') ?? [])].some((text) =>
      normalize(text).includes(query),
    )

  const sorted = items.filter(matches).sort(COMPARE[sort])
  return LOCATIONS.map((group) => ({
    location: group,
    items: sorted.filter((item) => item.location === group),
  })).filter((group) => group.items.length > 0)
}

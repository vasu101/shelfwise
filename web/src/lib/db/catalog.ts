import { fetchCatalog } from '@/lib/api/catalog'
import { normalize } from '@/lib/domain/text'
import type { CatalogItem } from '@/lib/domain/types'
import { db } from './db'
import { getMeta } from './meta'

export const MAX_SUGGESTIONS = 8

export const listCatalog = (): Promise<CatalogItem[]> => db.catalog.toArray()

/** Downloads the catalog if it changed. Returns the version now stored. */
export async function refreshCatalog(): Promise<string> {
  const stored =
    (await db.catalog.count()) > 0 ? await getMeta('catalogVersion') : undefined
  const catalog = await fetchCatalog(stored)
  if (catalog === null) return stored ?? ''

  await db.transaction('rw', db.catalog, db.meta, async () => {
    await db.catalog.clear()
    await db.catalog.bulkPut(catalog.items)
    await db.meta.put({ key: 'catalogVersion', value: catalog.version })
  })
  return catalog.version
}

/** Lower is better; null when the item doesn't match. */
function matchRank(item: CatalogItem, query: string): number | null {
  const name = normalize(item.name)
  const aliases = item.aliases.map(normalize)
  if (name === query || aliases.includes(query)) return 0
  if (name.startsWith(query)) return 1
  if (aliases.some((alias) => alias.startsWith(query))) return 2
  return name.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(query))
    ? 3
    : null
}

/** Name suggestions by prefix, on the name or an alias. */
export function suggestCatalogItems(
  catalog: CatalogItem[],
  text: string,
): CatalogItem[] {
  const query = normalize(text)
  if (!query) return []
  return catalog
    .flatMap((item) => {
      const rank = matchRank(item, query)
      return rank === null ? [] : [{ item, rank }]
    })
    .sort(
      (a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name),
    )
    .slice(0, MAX_SUGGESTIONS)
    .map(({ item }) => item)
}

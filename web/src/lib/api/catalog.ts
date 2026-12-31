import { apiGet } from './client'
import type { components } from './schema.gen'

type Catalog = components['schemas']['Catalog']

/** Returns null when `knownVersion` is still current. */
export async function fetchCatalog(
  knownVersion?: string,
): Promise<Catalog | null> {
  const response = await apiGet(
    '/api/v1/catalog',
    knownVersion ? { 'If-None-Match': `"${knownVersion}"` } : {},
  )
  return response.status === 304 ? null : ((await response.json()) as Catalog)
}

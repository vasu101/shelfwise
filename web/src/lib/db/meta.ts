import { DEFAULT_SETTINGS, type Settings } from '@/lib/domain/types'
import { db, type MetaValues } from './db'

export async function getMeta<K extends keyof MetaValues>(
  key: K,
): Promise<MetaValues[K] | undefined> {
  const row = await db.meta.get(key)
  return row?.value as MetaValues[K] | undefined
}

export const getSettings = async (): Promise<Settings> =>
  (await getMeta('settings')) ?? DEFAULT_SETTINGS

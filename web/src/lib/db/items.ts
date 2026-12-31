import { today } from '@/lib/domain/dates'
import type {
  Category,
  IsoDate,
  Location,
  PantryItem,
  Unit,
} from '@/lib/domain/types'
import { db } from './db'

/** The fields a person edits in the add/edit sheet. */
export type ItemDraft = {
  name: string
  category: Category
  location: Location
  quantity: number
  unit: Unit
  expiresOn: IsoDate
  priceMinor: number | null
  catalogItemId: string | null
  notes: string | null
}

/** Writes the record and its outbox op together, docs/02 §6.1. */
async function putItem(
  record: Omit<PantryItem, 'clientModifiedAt'>,
): Promise<void> {
  const clientModifiedAt = new Date().toISOString()
  const { deleted, version, ...fields } = record
  const payload = { ...fields, clientModifiedAt }
  await db.transaction('rw', db.items, db.outbox, async () => {
    await db.items.put({ ...payload, deleted, version })
    await db.outbox.put({
      key: `PANTRY_ITEM:${record.id}`,
      opId: crypto.randomUUID(),
      entity: 'PANTRY_ITEM',
      action: 'UPSERT',
      id: record.id,
      clientModifiedAt,
      payload,
    })
  })
}

export async function addItem(draft: ItemDraft): Promise<string> {
  const id = crypto.randomUUID()
  await putItem({
    ...draft,
    id,
    initialQuantity: draft.quantity,
    addedOn: today(),
    openedOn: null,
    status: 'ACTIVE',
    resolvedOn: null,
    deleted: false,
    version: 0,
  })
  return id
}

export async function updateItem(id: string, draft: ItemDraft): Promise<void> {
  await db.transaction('rw', db.items, db.outbox, async () => {
    const existing = await db.items.get(id)
    if (!existing || existing.deleted) return
    await putItem({
      ...existing,
      ...draft,
      // Correcting the amount upwards keeps quantity ≤ initialQuantity.
      initialQuantity: Math.max(existing.initialQuantity, draft.quantity),
    })
  })
}

export const listActiveItems = (): Promise<PantryItem[]> =>
  db.items
    .where('status')
    .equals('ACTIVE')
    .filter((item) => !item.deleted)
    .toArray()

/** null when the item doesn't exist or is no longer in the pantry. */
export async function getActiveItem(id: string): Promise<PantryItem | null> {
  const item = await db.items.get(id)
  return item && !item.deleted && item.status === 'ACTIVE' ? item : null
}

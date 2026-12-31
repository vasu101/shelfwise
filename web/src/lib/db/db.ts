import Dexie, { type EntityTable } from 'dexie'
import type {
  CatalogItem,
  PantryItem,
  PantryItemPayload,
  Settings,
  ShoppingEntry,
  ShoppingEntryPayload,
} from '@/lib/domain/types'

type OpBase = {
  /** `${entity}:${id}`, so a newer write replaces the pending op. */
  key: string
  opId: string
  id: string
  clientModifiedAt: string
}

export type OutboxOp = OpBase &
  (
    | { entity: 'PANTRY_ITEM'; action: 'UPSERT'; payload: PantryItemPayload }
    | {
        entity: 'SHOPPING_ENTRY'
        action: 'UPSERT'
        payload: ShoppingEntryPayload
      }
  )

export type MetaValues = {
  catalogVersion: string
  settings: Settings
}

export type MetaRow = {
  [K in keyof MetaValues]: { key: K; value: MetaValues[K] }
}[keyof MetaValues]

/** Client storage, docs/02 §6.1. */
export const db = new Dexie('shelfwise') as Dexie & {
  items: EntityTable<PantryItem, 'id'>
  shoppingEntries: EntityTable<ShoppingEntry, 'id'>
  catalog: EntityTable<CatalogItem, 'id'>
  outbox: EntityTable<OutboxOp, 'key'>
  meta: EntityTable<MetaRow, 'key'>
}

db.version(1).stores({
  items: 'id, status',
  shoppingEntries: 'id',
  catalog: 'id',
  outbox: 'key',
  meta: 'key',
})

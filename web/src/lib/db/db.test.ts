import { beforeEach, describe, expect, it, vi } from 'vitest'
import { today } from '@/lib/domain/dates'
import { milk, pantryItem, rice } from '@/test/fixtures'
import { refreshCatalog, suggestCatalogItems } from './catalog'
import { db } from './db'
import {
  addItem,
  getActiveItem,
  listActiveItems,
  updateItem,
  type ItemDraft,
} from './items'

const draft: ItemDraft = {
  name: 'Milk',
  category: 'DAIRY',
  location: 'FRIDGE',
  quantity: 2,
  unit: 'L',
  expiresOn: '2026-12-28',
  priceMinor: 6800,
  catalogItemId: 'milk',
  notes: null,
}

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
})

describe('items', () => {
  it('writes the record and its outbox op together', async () => {
    const id = await addItem(draft)

    const item = await db.items.get(id)
    expect(item).toMatchObject({
      ...draft,
      initialQuantity: 2,
      addedOn: today(),
      status: 'ACTIVE',
      resolvedOn: null,
      deleted: false,
      version: 0,
    })
    const op = await db.outbox.get(`PANTRY_ITEM:${id}`)
    expect(op).toMatchObject({
      entity: 'PANTRY_ITEM',
      action: 'UPSERT',
      id,
      clientModifiedAt: item?.clientModifiedAt,
    })
    expect(op?.payload).toMatchObject({ ...draft, id })
    expect(op?.payload).not.toHaveProperty('version')
    expect(op?.payload).not.toHaveProperty('deleted')
  })

  it('stores nothing when the outbox write fails', async () => {
    vi.spyOn(db.outbox, 'put').mockRejectedValueOnce(new Error('disk full'))
    await expect(addItem(draft)).rejects.toThrow('disk full')
    expect(await db.items.count()).toBe(0)
  })

  it('coalesces edits into one op with a new opId', async () => {
    const id = await addItem(draft)
    const first = await db.outbox.get(`PANTRY_ITEM:${id}`)
    await updateItem(id, { ...draft, name: 'Oat milk' })

    const ops = await db.outbox.toArray()
    expect(ops).toHaveLength(1)
    expect(ops[0]?.payload.name).toBe('Oat milk')
    expect(ops[0]?.opId).not.toBe(first?.opId)
  })

  it('keeps quantity within initialQuantity when edited', async () => {
    const id = await addItem(draft)
    await updateItem(id, { ...draft, quantity: 1 })
    expect(await db.items.get(id)).toMatchObject({
      quantity: 1,
      initialQuantity: 2,
    })
    await updateItem(id, { ...draft, quantity: 5 })
    expect(await db.items.get(id)).toMatchObject({
      quantity: 5,
      initialQuantity: 5,
    })
  })

  it('hides deleted and resolved items', async () => {
    const active = pantryItem()
    const deleted = pantryItem({ deleted: true })
    const used = pantryItem({ status: 'USED', resolvedOn: '2026-12-22' })
    await db.items.bulkPut([active, deleted, used])

    expect(await listActiveItems()).toEqual([active])
    expect(await getActiveItem(deleted.id)).toBeNull()
    expect(await getActiveItem(used.id)).toBeNull()
  })
})

describe('refreshCatalog', () => {
  const respond = (status: number, body?: unknown) => {
    const fetchMock = vi.fn(async () =>
      status === 304
        ? new Response(null, { status })
        : Response.json(body, { status }),
    )
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('stores the catalog, then revalidates with its version', async () => {
    const first = respond(200, { version: 'abc', items: [milk, rice] })
    await refreshCatalog()
    expect(await db.catalog.count()).toBe(2)
    expect(first).toHaveBeenCalledWith('/api/v1/catalog', {
      headers: { Accept: 'application/json' },
    })

    const second = respond(304)
    expect(await refreshCatalog()).toBe('abc')
    expect(await db.catalog.count()).toBe(2)
    expect(second).toHaveBeenCalledWith('/api/v1/catalog', {
      headers: { Accept: 'application/json', 'If-None-Match': '"abc"' },
    })
  })

  it('replaces old rows when the version changes', async () => {
    respond(200, { version: 'abc', items: [milk, rice] })
    await refreshCatalog()
    respond(200, { version: 'def', items: [rice] })
    expect(await refreshCatalog()).toBe('def')
    expect(await db.catalog.toArray()).toEqual([rice])
  })

  it('keeps the stored catalog when the request fails', async () => {
    respond(200, { version: 'abc', items: [milk] })
    await refreshCatalog()
    respond(500, {})
    await expect(refreshCatalog()).rejects.toThrow('500')
    expect(await db.catalog.count()).toBe(1)
  })
})

describe('suggestCatalogItems', () => {
  const named = (id: string, name: string, aliases: string[] = []) => ({
    ...milk,
    id,
    name,
    aliases,
  })
  const names = (text: string, catalog = [milk, rice]) =>
    suggestCatalogItems(catalog, text).map((item) => item.name)

  it('matches names, aliases and later words by prefix', () => {
    expect(names('MIL')).toEqual(['Milk'])
    expect(names('dood')).toEqual(['Milk'])
    expect(names('ric')).toEqual(['Basmati rice'])
    expect(names('ilk')).toEqual([])
    expect(names(' ')).toEqual([])
  })

  it('puts an exact alias ahead of longer matches', () => {
    const gourd = named('bottle-gourd', 'Bottle gourd', ['doodhi'])
    expect(names('doodh', [gourd, milk])).toEqual(['Milk', 'Bottle gourd'])
  })

  it('puts name matches first and returns at most 8', () => {
    const catalog = [
      named('a', 'Coconut milk'),
      named('b', 'Dairy drink', ['milk drink']),
      named('c', 'Milk'),
      ...Array.from({ length: 9 }, (_, i) => named(`z${i}`, `Coconut milk ${i}`)),
    ]
    const result = names('milk', catalog)
    expect(result.slice(0, 3)).toEqual(['Milk', 'Dairy drink', 'Coconut milk'])
    expect(result).toHaveLength(8)
  })
})

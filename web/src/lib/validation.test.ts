import { describe, expect, it } from 'vitest'
import { itemFormSchema, type ItemFormValues } from './validation'

const schema = itemFormSchema({ addedOn: '2026-12-21', currency: 'INR' })
const valid: ItemFormValues = {
  name: 'Milk',
  category: 'DAIRY',
  location: 'FRIDGE',
  quantity: 1,
  unit: 'L',
  expiresOn: '2026-12-28',
  price: '',
  notes: '',
}

describe('itemFormSchema', () => {
  it.each<Partial<ItemFormValues>>([
    { name: 'x'.repeat(80) },
    { quantity: 0.01 },
    { quantity: 9999.99 },
    { quantity: 1.1 },
    { expiresOn: '2025-12-21' },
    { expiresOn: '2036-12-18' },
    { price: '0' },
    { price: '100000' },
    { notes: 'x'.repeat(280) },
  ])('accepts %o', (over) => {
    expect(schema.safeParse({ ...valid, ...over }).success).toBe(true)
  })

  it.each<[keyof ItemFormValues, unknown]>([
    ['name', '   '],
    ['name', 'x'.repeat(81)],
    ['quantity', 0],
    ['quantity', -1],
    ['quantity', 10000],
    ['quantity', 1.234],
    ['quantity', Number.NaN],
    ['expiresOn', ''],
    ['expiresOn', '2025-12-20'],
    ['expiresOn', '2036-12-19'],
    ['price', '100000.01'],
    ['price', '-5'],
    ['price', 'ten'],
    ['notes', 'x'.repeat(281)],
    ['category', 'CHEESE'],
    ['location', 'SHED'],
    ['unit', 'LB'],
  ])('rejects %s = %s', (field, value) => {
    const result = schema.safeParse({ ...valid, [field]: value })
    expect(result.error?.issues[0]?.path).toEqual([field])
  })

  it('trims the name', () => {
    expect(schema.parse({ ...valid, name: ' Milk ' }).name).toBe('Milk')
  })
})

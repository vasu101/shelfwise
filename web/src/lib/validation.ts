import { z } from 'zod'
import { addDays } from '@/lib/domain/dates'
import { parseMinor } from '@/lib/domain/money'
import {
  CATEGORIES,
  LOCATIONS,
  UNITS,
  type IsoDate,
} from '@/lib/domain/types'

const MAX_QUANTITY = 9999.99
const MAX_PRICE_MINOR = 10_000_000

/** Add/edit form rules, mirroring docs/02 §8. */
export const itemFormSchema = ({
  addedOn,
  currency,
}: {
  addedOn: IsoDate
  currency: string
}) =>
  z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Enter a name')
      .max(80, 'Use 80 characters or fewer'),
    category: z.enum(CATEGORIES),
    location: z.enum(LOCATIONS),
    quantity: z
      .number('Enter a quantity')
      .positive('Must be more than 0')
      .max(MAX_QUANTITY, `Must be ${MAX_QUANTITY} or less`)
      .refine(
        (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6,
        'Use at most 2 decimal places',
      ),
    unit: z.enum(UNITS),
    expiresOn: z.iso
      .date('Enter a date')
      .refine(
        (value) => value >= addDays(addedOn, -365),
        'This date is too far in the past',
      )
      .refine(
        (value) => value <= addDays(addedOn, 3650),
        'This date is too far in the future',
      ),
    price: z
      .string()
      .trim()
      .refine((value) => {
        if (value === '') return true
        const minor = parseMinor(value, currency)
        return minor >= 0 && minor <= MAX_PRICE_MINOR
      }, 'Enter a valid price'),
    notes: z.string().trim().max(280, 'Use 280 characters or fewer'),
  })

export type ItemFormValues = z.infer<ReturnType<typeof itemFormSchema>>

import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import {
  Controller,
  useForm,
  useWatch,
  type FieldErrors,
} from 'react-hook-form'
import { LocationIcon } from '@/components/location-icon'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import type { ItemDraft } from '@/lib/db/items'
import { addDays, addMonths } from '@/lib/domain/dates'
import { suggestExpiry } from '@/lib/domain/expiry'
import {
  CATEGORY_LABELS,
  LOCATION_LABELS,
  UNIT_LABELS,
} from '@/lib/domain/labels'
import {
  currencySymbol,
  formatMinorForInput,
  parseMinor,
} from '@/lib/domain/money'
import { containsPhrase } from '@/lib/domain/text'
import {
  CATEGORIES,
  LOCATIONS,
  UNITS,
  type CatalogItem,
  type IsoDate,
  type Location,
  type PantryItem,
} from '@/lib/domain/types'
import { cn } from '@/lib/utils'
import { itemFormSchema, type ItemFormValues } from '@/lib/validation'
import { NameCombobox } from './name-combobox'

const DATE_CHIPS: { label: string; from: (date: IsoDate) => IsoDate }[] = [
  { label: '+3d', from: (date) => addDays(date, 3) },
  { label: '+1w', from: (date) => addDays(date, 7) },
  { label: '+2w', from: (date) => addDays(date, 14) },
  { label: '+1m', from: (date) => addMonths(date, 1) },
]

const LOCATION_PHRASES: Record<Location, string> = {
  FRIDGE: 'in the fridge',
  FREEZER: 'in the freezer',
  PANTRY: 'in the pantry',
}

const CONTROL = 'h-11 rounded-md md:text-base'

type ItemFormProps = {
  catalog: CatalogItem[]
  currency: string
  /** Today, or the date an existing item was added. */
  addedOn: IsoDate
  today: IsoDate
  /** Set when editing. */
  item?: PantryItem
  initialName?: string
  onSave: (draft: ItemDraft) => Promise<void>
  onDone: () => void
}

function blankValues(
  location: Location,
  addedOn: IsoDate,
  name = '',
): ItemFormValues {
  return {
    name,
    category: 'OTHER',
    location,
    quantity: 1,
    unit: 'PCS',
    expiresOn: suggestExpiry(null, location, addedOn).expiresOn,
    price: '',
    notes: '',
  }
}

function valuesFrom(item: PantryItem, currency: string): ItemFormValues {
  return {
    name: item.name,
    category: item.category,
    location: item.location,
    quantity: item.quantity,
    unit: item.unit,
    expiresOn: item.expiresOn,
    price:
      item.priceMinor === null
        ? ''
        : formatMinorForInput(item.priceMinor, currency),
    notes: item.notes ?? '',
  }
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && (
        <p className="text-sm text-muted-foreground" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="text-sm text-destructive" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

/**
 * Fields of S05. Picking a catalog item fills in category, location and expiry
 * date; the date then follows the location until it is edited by hand.
 */
export function ItemForm({
  catalog,
  currency,
  addedOn,
  today,
  item,
  initialName,
  onSave,
  onDone,
}: ItemFormProps) {
  const uid = useId()
  const fieldId = (name: keyof ItemFormValues) => `${uid}-${name}`

  const [catalogItemId, setCatalogItemId] = useState(
    item?.catalogItemId ?? null,
  )
  const [dateEdited, setDateEdited] = useState(item !== undefined)
  // Counts automatic date changes, to replay the highlight.
  const [autoFills, setAutoFills] = useState(0)
  const [showMore, setShowMore] = useState(false)
  const [addedCount, setAddedCount] = useState(0)
  const [saveFailed, setSaveFailed] = useState(false)
  // Held while saving and after the last save: the form stays mounted while the
  // sheet closes, and a second Save must not add the item again.
  const saveLock = useRef(false)

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    getValues,
    setFocus,
    formState: { errors, isSubmitting, touchedFields },
  } = useForm<ItemFormValues>({
    resolver: zodResolver(itemFormSchema({ addedOn, currency })),
    defaultValues: item
      ? valuesFrom(item, currency)
      : blankValues('FRIDGE', addedOn, initialName),
  })
  const [name, location] = useWatch({ control, name: ['name', 'location'] })

  const catalogItem =
    catalog.find((candidate) => candidate.id === catalogItemId) ?? null
  const suggestion = suggestExpiry(catalogItem, location, addedOn)

  const describedBy = (field: keyof ItemFormValues, hasHint = false) =>
    [
      hasHint && `${fieldId(field)}-hint`,
      errors[field] && `${fieldId(field)}-error`,
    ]
      .filter(Boolean)
      .join(' ') || undefined

  const fillDate = (source: CatalogItem | null, at: Location) => {
    setValue('expiresOn', suggestExpiry(source, at, addedOn).expiresOn, {
      shouldValidate: true,
    })
    setDateEdited(false)
    setAutoFills((count) => count + 1)
  }

  const pickCatalogItem = (picked: CatalogItem) => {
    setCatalogItemId(picked.id)
    setValue('name', picked.name, { shouldValidate: true })
    setValue('category', picked.category)
    setValue('location', picked.defaultLocation)
    fillDate(picked, picked.defaultLocation)
  }

  const changeName = (value: string) => {
    setValue('name', value, { shouldValidate: errors.name !== undefined })
    // "Milk 2%" is still milk. The guidance goes once the name no longer contains
    // a known name of the catalog item.
    const stillMatches =
      catalogItem &&
      [catalogItem.name, ...catalogItem.aliases].some((known) =>
        containsPhrase(value, known),
      )
    if (catalogItem && !stillMatches) {
      setCatalogItemId(null)
      // A category chosen by hand stays.
      if (!item && getValues('category') === catalogItem.category) {
        setValue('category', 'OTHER')
      }
      if (!dateEdited) fillDate(null, location)
    }
  }

  const changeLocation = (value: Location) => {
    setValue('location', value)
    if (!dateEdited) fillDate(catalogItem, value)
  }

  const stepQuantity = (by: number) => {
    const current = getValues('quantity')
    const next = (Number.isFinite(current) ? current : 0) + by
    if (next > 0) {
      setValue('quantity', Math.round(next * 100) / 100, {
        shouldValidate: true,
      })
    }
  }

  /**
   * Stores the item and reports whether that worked; a failure is shown in the
   * form. Success leaves the lock held for the caller to release.
   */
  const save = async (values: ItemFormValues): Promise<boolean> => {
    if (saveLock.current) return false
    saveLock.current = true
    setSaveFailed(false)
    const draft: ItemDraft = {
      name: values.name,
      category: values.category,
      location: values.location,
      quantity: values.quantity,
      unit: values.unit,
      expiresOn: values.expiresOn,
      priceMinor:
        values.price === '' ? null : parseMinor(values.price, currency),
      catalogItemId,
      notes: values.notes || null,
    }
    try {
      await onSave(draft)
      return true
    } catch {
      saveLock.current = false
      setSaveFailed(true)
      return false
    }
  }

  const revealHiddenErrors = (invalid: FieldErrors<ItemFormValues>) => {
    if (invalid.category || invalid.price || invalid.notes) {
      // Rendered at once, because the form focuses the first invalid field next.
      flushSync(() => setShowMore(true))
    }
  }

  const submit = () =>
    handleSubmit(async (values) => {
      if (await save(values)) onDone()
    }, revealHiddenErrors)()

  const submitAndAddAnother = () =>
    handleSubmit(async (values) => {
      if (!(await save(values))) return
      reset(blankValues(values.location, addedOn))
      setCatalogItemId(null)
      setDateEdited(false)
      setAddedCount((count) => count + 1)
      saveLock.current = false
    }, revealHiddenErrors)()

  // reset() unregisters the fields until the next render, so focus after it.
  useEffect(() => {
    if (addedCount > 0) setFocus('name')
  }, [addedCount, setFocus])

  // A new item left open past midnight is added on the new day, so a suggested
  // date moves with it.
  const followNewDay = useEffectEvent(() => {
    if (!item && !dateEdited) fillDate(catalogItem, location)
  })
  const shownAddedOn = useRef(addedOn)
  useEffect(() => {
    if (shownAddedOn.current === addedOn) return
    shownAddedOn.current = addedOn
    followNewDay()
  }, [addedOn])

  const dateHint = dateEdited ? null : catalogItem && suggestion.basis ? (
    <>
      Suggested: {suggestion.days} {suggestion.days === 1 ? 'day' : 'days'}{' '}
      {LOCATION_PHRASES[suggestion.basis]}
      {catalogItem.source === 'FOODKEEPER' && ' · USDA FoodKeeper'}
    </>
  ) : name.trim() && touchedFields.name ? (
    'No storage guidance used. Check the date.'
  ) : null

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void submit()
      }}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-1 pb-5 md:px-6">
        <Field
          error={errors.name?.message}
          id={fieldId('name')}
          label="Name"
        >
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <NameCombobox
                aria-describedby={describedBy('name')}
                aria-invalid={errors.name !== undefined}
                catalog={catalog}
                defaultOpen={initialName !== undefined}
                id={fieldId('name')}
                onBlur={field.onBlur}
                onPick={pickCatalogItem}
                onValueChange={changeName}
                ref={field.ref}
                value={field.value}
              />
            )}
          />
        </Field>

        <div className="flex flex-col gap-2">
          <Label asChild>
            <span id={fieldId('location')}>Location</span>
          </Label>
          <ToggleGroup
            aria-labelledby={fieldId('location')}
            className="grid w-full grid-cols-3"
            onValueChange={(value) => {
              if (value) changeLocation(value as Location)
            }}
            spacing={0}
            type="single"
            value={location}
            variant="outline"
          >
            {LOCATIONS.map((option) => (
              <ToggleGroupItem
                className="h-11 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                key={option}
                value={option}
              >
                <LocationIcon location={option} />
                {LOCATION_LABELS[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        <Field
          error={errors.expiresOn?.message}
          hint={dateHint}
          id={fieldId('expiresOn')}
          label="Expires"
        >
          <div className="relative">
            {autoFills > 0 && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-suggested rounded-md"
                key={autoFills}
              />
            )}
            <Input
              {...register('expiresOn', {
                onChange: () => setDateEdited(true),
              })}
              aria-describedby={describedBy('expiresOn', dateHint !== null)}
              aria-invalid={errors.expiresOn !== undefined}
              className={cn(CONTROL, 'relative tabular-nums')}
              id={fieldId('expiresOn')}
              type="date"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            {DATE_CHIPS.map(({ label, from }) => (
              <Button
                aria-label={`Set expiry to ${label} from today`}
                className="h-11 rounded-full"
                key={label}
                onClick={() => {
                  setValue('expiresOn', from(today), { shouldValidate: true })
                  setDateEdited(true)
                }}
                type="button"
                variant="outline"
              >
                {label}
              </Button>
            ))}
          </div>
        </Field>

        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <Field
            error={errors.quantity?.message}
            id={fieldId('quantity')}
            label="Quantity"
          >
            <div className="flex gap-2">
              <Button
                aria-label="Decrease quantity"
                className="size-11 rounded-md"
                onClick={() => stepQuantity(-1)}
                type="button"
                variant="outline"
              >
                <Minus />
              </Button>
              <Input
                {...register('quantity', { valueAsNumber: true })}
                aria-describedby={describedBy('quantity')}
                aria-invalid={errors.quantity !== undefined}
                className={cn(
                  CONTROL,
                  'flex-1 [appearance:textfield] text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none',
                )}
                id={fieldId('quantity')}
                inputMode="decimal"
                step="any"
                type="number"
              />
              <Button
                aria-label="Increase quantity"
                className="size-11 rounded-md"
                onClick={() => stepQuantity(1)}
                type="button"
                variant="outline"
              >
                <Plus />
              </Button>
            </div>
          </Field>
          <Field id={fieldId('unit')} label="Unit">
            <Controller
              control={control}
              name="unit"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger
                    className="w-full rounded-md text-base data-[size=default]:h-11"
                    id={fieldId('unit')}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {UNITS.map((unit) => (
                      <SelectItem className="min-h-11" key={unit} value={unit}>
                        {UNIT_LABELS[unit]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
        </div>

        <Button
          aria-controls={`${uid}-more`}
          aria-expanded={showMore}
          className="h-11 self-start rounded-md"
          onClick={() => setShowMore(!showMore)}
          type="button"
          variant="ghost"
        >
          More
          <ChevronDown className={cn(showMore && 'rotate-180')} />
        </Button>

        <div
          className={cn('flex flex-col gap-5', !showMore && 'hidden')}
          id={`${uid}-more`}
        >
          <Field id={fieldId('category')} label="Category">
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger
                    className="w-full rounded-md text-base data-[size=default]:h-11"
                    id={fieldId('category')}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((category) => (
                      <SelectItem
                        className="min-h-11"
                        key={category}
                        value={category}
                      >
                        {CATEGORY_LABELS[category]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </Field>
          <Field
            error={errors.price?.message}
            id={fieldId('price')}
            label="Price"
          >
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-3 flex items-center text-muted-foreground"
              >
                {currencySymbol(currency)}
              </span>
              <Input
                {...register('price')}
                aria-describedby={describedBy('price')}
                aria-invalid={errors.price !== undefined}
                className={cn(CONTROL, 'pl-10 tabular-nums')}
                id={fieldId('price')}
                inputMode="decimal"
              />
            </div>
          </Field>
          <Field
            error={errors.notes?.message}
            id={fieldId('notes')}
            label="Notes"
          >
            <Textarea
              {...register('notes')}
              aria-describedby={describedBy('notes')}
              aria-invalid={errors.notes !== undefined}
              className="rounded-md md:text-base"
              id={fieldId('notes')}
            />
          </Field>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] md:px-6">
        {saveFailed && (
          <p className="w-full text-sm text-destructive" role="alert">
            Couldn’t save this item. Try again.
          </p>
        )}
        <p aria-live="polite" className="mr-auto">
          {addedCount > 0 && (
            <span className="rounded-full bg-muted px-2 py-1 text-sm whitespace-nowrap sm:px-3 font-medium tabular-nums">
              {addedCount} added
            </span>
          )}
        </p>
        {!item && (
          <Button
            className="h-11 rounded-md px-3 sm:px-4"
            disabled={isSubmitting}
            onClick={() => void submitAndAddAnother()}
            type="button"
            variant="outline"
          >
            Save & add another
          </Button>
        )}
        <Button
          className="h-11 rounded-md px-4 sm:px-6"
          disabled={isSubmitting}
          type="submit"
        >
          Save
        </Button>
      </div>
    </form>
  )
}

import { useId, useState, type ComponentProps, type KeyboardEvent } from 'react'
import { CategoryIcon } from '@/components/category-icon'
import { Input } from '@/components/ui/input'
import { suggestCatalogItems } from '@/lib/db/catalog'
import { CATEGORY_LABELS, LOCATION_LABELS } from '@/lib/domain/labels'
import type { CatalogItem } from '@/lib/domain/types'
import { cn } from '@/lib/utils'

type NameComboboxProps = Omit<
  ComponentProps<typeof Input>,
  'value' | 'onChange' | 'onBlur'
> & {
  catalog: CatalogItem[]
  value: string
  onValueChange: (value: string) => void
  onPick: (item: CatalogItem) => void
  onBlur: () => void
  /** Shows suggestions for the initial value without waiting for typing. */
  defaultOpen?: boolean
}

/** Free-text name field with catalog suggestions. */
export function NameCombobox({
  catalog,
  value,
  onValueChange,
  onPick,
  onBlur,
  defaultOpen = false,
  className,
  ...props
}: NameComboboxProps) {
  const listId = useId()
  const [open, setOpen] = useState(defaultOpen)
  const [active, setActive] = useState(0)

  const suggestions = open ? suggestCatalogItems(catalog, value) : []
  const expanded = suggestions.length > 0
  const optionId = (index: number) => `${listId}-${index}`

  const pick = (item: CatalogItem) => {
    setOpen(false)
    onPick(item)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return
    if (!expanded) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        setActive(0)
        setOpen(true)
      }
      return
    }
    const count = suggestions.length
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActive((active + 1) % count)
        break
      case 'ArrowUp':
        event.preventDefault()
        setActive((active - 1 + count) % count)
        break
      case 'Enter': {
        event.preventDefault()
        const item = suggestions[active]
        if (item) pick(item)
        break
      }
      case 'Escape':
        setOpen(false)
        break
    }
  }

  return (
    <div className="relative">
      <Input
        {...props}
        aria-activedescendant={expanded ? optionId(active) : undefined}
        aria-autocomplete="list"
        aria-controls={expanded ? listId : undefined}
        aria-expanded={expanded}
        autoComplete="off"
        className={cn('h-11 rounded-md md:text-base', className)}
        onBlur={() => {
          setOpen(false)
          onBlur()
        }}
        onChange={(event) => {
          setOpen(true)
          setActive(0)
          onValueChange(event.target.value)
        }}
        onKeyDown={onKeyDown}
        role="combobox"
        value={value}
      />
      {expanded && (
        <ul
          aria-label="Suggestions"
          className="absolute inset-x-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-lg"
          id={listId}
          role="listbox"
        >
          {suggestions.map((item, index) => (
            <li
              aria-selected={index === active}
              className={cn(
                'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5',
                index === active && 'bg-accent text-accent-foreground',
              )}
              id={optionId(index)}
              key={item.id}
              onClick={() => pick(item)}
              // Keeps focus in the field so the click isn't lost to blur.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              ref={(node) => {
                if (index === active) node?.scrollIntoView({ block: 'nearest' })
              }}
              role="option"
            >
              <CategoryIcon category={item.category} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-base/6">{item.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {CATEGORY_LABELS[item.category]} ·{' '}
                  {LOCATION_LABELS[item.defaultLocation]}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

import { useLiveQuery } from 'dexie-react-hooks'
import { X } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet'
import { listCatalog } from '@/lib/db/catalog'
import { addItem, updateItem, type ItemDraft } from '@/lib/db/items'
import { getSettings } from '@/lib/db/meta'
import { useToday } from '@/lib/domain/dates'
import type { PantryItem } from '@/lib/domain/types'
import { ItemForm } from './item-form'

type ItemSheetProps = {
  open: boolean
  onClose: () => void
  /** Edits this item; adds a new one when omitted. */
  item?: PantryItem
  initialName?: string
}

/** S05: a bottom sheet on phones and a centred dialog from `md`. */
export function ItemSheet({
  open,
  onClose,
  item,
  initialName,
}: ItemSheetProps) {
  const today = useToday()
  const catalog = useLiveQuery(listCatalog)
  const settings = useLiveQuery(getSettings)
  const openerRef = useRef<Element | null>(null)

  const save = async (draft: ItemDraft) => {
    if (item) await updateItem(item.id, draft)
    else await addItem(draft)
  }

  return (
    <Sheet
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      open={open && catalog !== undefined && settings !== undefined}
    >
      <SheetContent
        aria-describedby={undefined}
        className="max-h-[92dvh] gap-0 text-base data-[side=bottom]:rounded-t-3xl md:data-[side=bottom]:inset-auto md:data-[side=bottom]:top-1/2 md:data-[side=bottom]:left-1/2 md:data-[side=bottom]:w-[calc(100%-3rem)] md:data-[side=bottom]:max-w-[560px] md:data-[side=bottom]:-translate-x-1/2 md:data-[side=bottom]:-translate-y-1/2 md:data-[side=bottom]:rounded-3xl md:data-[side=bottom]:border md:data-[side=bottom]:data-open:slide-in-from-bottom-0"
        // The sheet is opened by URL, so Radix has no trigger to return focus to.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (openerRef.current instanceof HTMLElement) {
            openerRef.current.focus()
          }
        }}
        onOpenAutoFocus={(event) => {
          openerRef.current = document.activeElement
          if (!item && event.currentTarget instanceof HTMLElement) {
            event.preventDefault()
            event.currentTarget
              .querySelector<HTMLElement>('[role="combobox"]')
              ?.focus()
          }
        }}
        onEscapeKeyDown={(event) => {
          // The first Escape closes an open suggestion list, not the sheet.
          const { activeElement } = document
          if (
            activeElement?.getAttribute('role') === 'combobox' &&
            activeElement.getAttribute('aria-expanded') === 'true'
          ) {
            event.preventDefault()
          }
        }}
        showCloseButton={false}
        side="bottom"
      >
        <div className="flex items-center justify-between py-3 pr-2 pl-4 md:pr-4 md:pl-6">
          <SheetTitle className="font-display text-[22px]/7 font-semibold">
            {item ? 'Edit item' : 'Add item'}
          </SheetTitle>
          <SheetClose asChild>
            <Button
              aria-label="Close"
              className="size-11 rounded-md"
              variant="ghost"
            >
              <X className="size-5" />
            </Button>
          </SheetClose>
        </div>
        {catalog && settings && (
          <ItemForm
            addedOn={item?.addedOn ?? today}
            catalog={catalog}
            currency={settings.currency}
            initialName={initialName}
            item={item}
            onDone={onClose}
            onSave={save}
            today={today}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

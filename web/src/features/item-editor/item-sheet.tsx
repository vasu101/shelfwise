import { useLiveQuery } from 'dexie-react-hooks'
import { X } from 'lucide-react'
import { useRef, useState, type RefObject } from 'react'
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
  /** Receives focus on close when the control that opened the sheet is gone. */
  fallbackFocusRef: RefObject<HTMLElement | null>
}

/** S05: a bottom sheet on phones and a centred dialog from `md`. */
export function ItemSheet({
  open,
  onClose,
  item,
  initialName,
  fallbackFocusRef,
}: ItemSheetProps) {
  const today = useToday()
  const catalog = useLiveQuery(listCatalog)
  const settings = useLiveQuery(getSettings)
  const openerRef = useRef<Element | null>(null)

  // Each opening gets its own dialog and form, even while the last one is still
  // sliding out, and a closing sheet keeps showing the item it was opened for.
  const [shown, setShown] = useState({ open: false, item, opening: 0 })
  if (open !== shown.open || (open && item?.id !== shown.item?.id)) {
    setShown({
      open,
      item: open ? item : shown.item,
      opening: open ? shown.opening + 1 : shown.opening,
    })
  }
  const shownItem = shown.item

  const save = async (draft: ItemDraft) => {
    if (shownItem) await updateItem(shownItem.id, draft)
    else await addItem(draft)
  }

  return (
    <Sheet
      key={shown.opening}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      open={open && catalog !== undefined && settings !== undefined}
    >
      {/* The easing approximates the `sheet` spring of docs/03 §5, which doesn't overshoot. */}
      <SheetContent
        aria-describedby={undefined}
        className="max-h-[92dvh] gap-0 text-base duration-320 ease-[cubic-bezier(0.2,0.8,0.2,1)] data-[side=bottom]:rounded-t-3xl md:data-[side=bottom]:inset-auto md:data-[side=bottom]:top-1/2 md:data-[side=bottom]:left-1/2 md:data-[side=bottom]:w-[calc(100%-3rem)] md:data-[side=bottom]:max-w-[560px] md:data-[side=bottom]:-translate-x-1/2 md:data-[side=bottom]:-translate-y-1/2 md:data-[side=bottom]:rounded-3xl md:data-[side=bottom]:border md:duration-120 md:data-[side=bottom]:data-open:slide-in-from-bottom-0 md:data-open:zoom-in-98 md:data-[side=bottom]:data-closed:slide-out-to-bottom-0 md:data-closed:zoom-out-98"
        // The sheet is opened by URL, so Radix has no trigger to return focus to.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          const opener = openerRef.current
          const canReturn =
            opener instanceof HTMLElement &&
            opener.isConnected &&
            opener !== document.body
          ;(canReturn ? opener : fallbackFocusRef.current)?.focus()
        }}
        onOpenAutoFocus={(event) => {
          openerRef.current = document.activeElement
          if (!shownItem && event.currentTarget instanceof HTMLElement) {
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
            {shownItem ? 'Edit item' : 'Add item'}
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
            addedOn={shownItem?.addedOn ?? today}
            catalog={catalog}
            currency={settings.currency}
            initialName={initialName}
            item={shownItem}
            onDone={onClose}
            onSave={save}
            today={today}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}

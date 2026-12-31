import { Link, type To } from 'react-router'
import { LOCATION_LABELS, UNIT_LABELS } from '@/lib/domain/labels'
import type { PantryItem } from '@/lib/domain/types'
import { CategoryIcon } from './category-icon'
import { FreshnessBadge } from './freshness-badge'

type ItemRowProps = {
  item: PantryItem
  leadDays: number
  to: To
}

/** One pantry item, linking to its sheet. */
export function ItemRow({ item, leadDays, to }: ItemRowProps) {
  return (
    <Link
      className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-card-foreground hover:bg-muted"
      state={{ inApp: true }}
      to={to}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <CategoryIcon category={item.category} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 text-lg/6.5 font-medium wrap-anywhere">
          {item.name}
        </span>
        <span className="block truncate text-sm/5 text-muted-foreground tabular-nums">
          {item.quantity} {UNIT_LABELS[item.unit]} ·{' '}
          {LOCATION_LABELS[item.location]}
        </span>
      </span>
      <FreshnessBadge
        addedOn={item.addedOn}
        expiresOn={item.expiresOn}
        leadDays={leadDays}
      />
    </Link>
  )
}

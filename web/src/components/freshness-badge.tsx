import { AlarmClock, CircleAlert, Clock, Leaf } from 'lucide-react'
import { useToday } from '@/lib/domain/dates'
import { getFreshness, type FreshnessState } from '@/lib/domain/freshness'
import type { IsoDate } from '@/lib/domain/types'
import { cn } from '@/lib/utils'

const STYLES: Record<
  FreshnessState,
  { Icon: typeof Leaf; pill: string; bar: string }
> = {
  fresh: {
    Icon: Leaf,
    pill: 'bg-fresh text-signal-foreground',
    bar: 'fill-fresh',
  },
  soon: { Icon: Clock, pill: 'bg-soon text-signal-foreground', bar: 'fill-soon-bar' },
  today: {
    Icon: AlarmClock,
    pill: 'bg-today text-signal-foreground',
    bar: 'fill-today',
  },
  expired: {
    Icon: CircleAlert,
    pill: 'bg-expired text-primary-foreground',
    bar: 'fill-expired',
  },
}

type FreshnessBadgeProps = {
  addedOn: IsoDate
  expiresOn: IsoDate
  leadDays: number
}

/** Days left as icon, text and colour, over a bar of the remaining shelf life (docs/03 §3.3). */
export function FreshnessBadge({
  addedOn,
  expiresOn,
  leadDays,
}: FreshnessBadgeProps) {
  const today = useToday()
  const { state, label, remaining } = getFreshness(
    { addedOn, expiresOn },
    leadDays,
    today,
  )
  const { Icon, pill, bar } = STYLES[state]

  return (
    <span className="inline-flex shrink-0 flex-col gap-1">
      <span
        className={cn(
          'inline-flex items-center justify-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
          pill,
        )}
      >
        <Icon aria-hidden="true" className="size-3.5" />
        {label}
      </span>
      <svg
        aria-hidden="true"
        className="h-[3px] w-full overflow-hidden rounded-full bg-muted"
        preserveAspectRatio="none"
        viewBox="0 0 1 1"
      >
        <rect className={bar} height="1" width={remaining} />
      </svg>
    </span>
  )
}

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type EmptyStateProps = {
  Icon: LucideIcon
  title: string
  body?: string
  action: ReactNode
}

/** Fills a screen that has nothing to list. `action` is its one primary action. */
export function EmptyState({ Icon, title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-16 text-center">
      <span className="flex size-16 items-center justify-center rounded-3xl bg-muted text-primary">
        <Icon aria-hidden="true" className="size-8" strokeWidth={1.6} />
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-[22px]/7 font-semibold wrap-anywhere">
          {title}
        </h2>
        {body && <p className="text-muted-foreground">{body}</p>}
      </div>
      {action}
    </div>
  )
}

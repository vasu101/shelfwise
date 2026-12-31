import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { CATEGORY_LABELS } from '@/lib/domain/labels'
import { CATEGORIES, type Category } from '@/lib/domain/types'

type CategoryFilterProps = {
  selected: Category[]
  onChange: (selected: Category[]) => void
}

export function CategoryFilter({ selected, onChange }: CategoryFilterProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button className="h-11 rounded-md border-input px-3" variant="outline">
          <SlidersHorizontal />
          Category
          {selected.length > 0 && (
            <span className="rounded-full bg-primary px-2 text-xs/5 text-primary-foreground tabular-nums">
              {selected.length}
              <span className="sr-only"> selected</span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Filter by category"
        className="max-h-(--radix-popover-content-available-height) w-64 gap-0 overflow-y-auto rounded-2xl p-2"
      >
        {CATEGORIES.map((category) => (
          <label
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-base hover:bg-muted"
            key={category}
          >
            <Checkbox
              checked={selected.includes(category)}
              onCheckedChange={(checked) =>
                onChange(
                  CATEGORIES.filter((option) =>
                    option === category
                      ? checked === true
                      : selected.includes(option),
                  ),
                )
              }
            />
            {CATEGORY_LABELS[category]}
          </label>
        ))}
      </PopoverContent>
    </Popover>
  )
}

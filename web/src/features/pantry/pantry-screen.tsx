import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Refrigerator, Search } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import { EmptyState } from '@/components/empty-state'
import { ItemRow } from '@/components/item-row'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { ItemSheet } from '@/features/item-editor/item-sheet'
import { listCatalog } from '@/lib/db/catalog'
import { getActiveItem, listActiveItems } from '@/lib/db/items'
import { getSettings } from '@/lib/db/meta'
import { useOpenDatabase } from '@/lib/db/use-open-database'
import { LOCATION_LABELS } from '@/lib/domain/labels'
import { LOCATIONS } from '@/lib/domain/types'
import { CategoryFilter } from './category-filter'
import { buildGroups, readFilters, SORTS, type Sort } from './pantry-view'

const SEARCH_DEBOUNCE_MS = 100

const SORT_LABELS: Record<Sort, string> = {
  expiry: 'Expiring first',
  name: 'Name',
  recent: 'Recently added',
}

type SheetState = { inApp?: boolean; name?: string } | null

/** S04. Filters and open sheets live in the URL. */
export function PantryScreen() {
  useOpenDatabase()
  const navigate = useNavigate()
  const { id: editId } = useParams()
  const { key, pathname, state } = useLocation() as {
    key: string
    pathname: string
    state: SheetState
  }
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)

  const items = useLiveQuery(listActiveItems)
  const catalog = useLiveQuery(listCatalog)
  const settings = useLiveQuery(getSettings)
  const editItem = useLiveQuery(
    () => (editId ? getActiveItem(editId) : undefined),
    [editId],
  )

  const setFilter = (key: string, value: string) => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true, state },
    )
  }

  // The field updates at once and the URL follows. A change to the URL that
  // didn't come from the field (Back, a link) resets the field.
  const [search, setSearch] = useState(filters.q)
  const [urlQ, setUrlQ] = useState(filters.q)
  const [pushedQ, setPushedQ] = useState(filters.q)
  if (filters.q !== urlQ) {
    setUrlQ(filters.q)
    if (filters.q !== pushedQ) {
      setPushedQ(filters.q)
      setSearch(filters.q)
    }
  }
  const commitSearch = () => {
    // During the exit animation the URL already belongs to the next tab.
    if (search === pushedQ || !pathname.startsWith('/pantry')) return
    setPushedQ(search)
    setFilter('q', search)
  }
  useEffect(() => {
    const timer = setTimeout(commitSearch, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  })

  const listPath = (add: boolean) => {
    const next = new URLSearchParams(params)
    if (add) next.set('add', '1')
    else next.delete('add')
    return { pathname: '/pantry', search: next.toString() }
  }

  const openAdd = (name?: string) =>
    navigate(listPath(true), { state: { inApp: true, name } })

  // Back closes a sheet we opened; a sheet opened by URL has no entry behind it.
  // Closing twice (Save, then Escape) must not go back twice.
  const closedKey = useRef<string>(null)
  useEffect(() => {
    // Browser Forward returns to the entry of a closed sheet and opens it again.
    if (closedKey.current === key) closedKey.current = null
  }, [key])
  const closeSheet = () => {
    if (closedKey.current === key) return
    closedKey.current = key
    void (state?.inApp
      ? navigate(-1)
      : navigate(listPath(false), { replace: true }))
  }
  const addButtonRef = useRef<HTMLButtonElement>(null)

  const editing = editItem && editItem.id === editId ? editItem : undefined
  const adding = !editId && params.get('add') === '1'
  const query = filters.q.trim()
  const isFiltered = filters.location !== null || filters.categories.length > 0

  const clearFilters = () => {
    const next = new URLSearchParams(params)
    next.delete('loc')
    next.delete('cat')
    setParams(next, { replace: true })
  }

  let content = null
  if (items && catalog && settings) {
    const groups = buildGroups(items, catalog, filters)
    if (items.length === 0) {
      content = (
        <EmptyState
          Icon={Refrigerator}
          action={
            <Button
              className="h-11 rounded-md px-5"
              onClick={() => openAdd()}
            >
              Add item
            </Button>
          }
          body="Add what you have to see what to use first."
          title="Your shelves are empty"
        />
      )
    } else if (groups.length === 0) {
      content = (
        <EmptyState
          Icon={Search}
          action={
            query && !isFiltered ? (
              <Button
                className="h-auto min-h-11 max-w-full rounded-md px-5 whitespace-normal wrap-anywhere"
                onClick={() => openAdd(query)}
              >
                Add “{query}”
              </Button>
            ) : (
              <Button
                className="h-11 rounded-md px-5"
                onClick={clearFilters}
                variant="outline"
              >
                Clear filters
              </Button>
            )
          }
          body={
            isFiltered
              ? 'Try another location or category.'
              : 'Check the spelling, or add it now.'
          }
          title={
            query && !isFiltered
              ? `No “${query}” in your pantry`
              : 'Nothing matches these filters'
          }
        />
      )
    } else {
      content = groups.map((group) => (
        <section aria-label={LOCATION_LABELS[group.location]} key={group.location}>
          <h2 className="sticky top-15 z-1 flex items-baseline gap-2 bg-background py-2 text-lg/6.5 font-semibold">
            {LOCATION_LABELS[group.location]}
            <span className="text-sm font-normal text-muted-foreground tabular-nums">
              {group.items.length}
            </span>
          </h2>
          <ul className="flex flex-col gap-2">
            {group.items.map((item) => (
              <li key={item.id}>
                <ItemRow
                  item={item}
                  leadDays={settings.leadDays}
                  to={{
                    pathname: `/pantry/${item.id}`,
                    search: params.toString(),
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ))
    }
  }

  return (
    <div className="mx-auto flex min-h-[inherit] max-w-[720px] flex-col">
      <div className="sticky top-0 z-2 bg-background py-2">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          aria-label="Search your pantry"
          className="h-11 rounded-md pl-10 md:text-base"
          // Leaving the field for a row or button must not lose the last keystrokes.
          onBlur={commitSearch}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search"
          type="search"
          value={search}
        />
      </div>

      <div className="flex flex-wrap gap-2 py-2">
        <ToggleGroup
          aria-label="Location"
          className="grid w-full grid-cols-4 md:w-auto md:flex-1"
          onValueChange={(value) => {
            if (value) setFilter('loc', value === 'all' ? '' : value)
          }}
          spacing={0}
          type="single"
          value={filters.location?.toLowerCase() ?? 'all'}
          variant="outline"
        >
          <ToggleGroupItem
            className="h-11 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
            value="all"
          >
            All
          </ToggleGroupItem>
          {LOCATIONS.map((location) => (
            <ToggleGroupItem
              className="h-11 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
              key={location}
              value={location.toLowerCase()}
            >
              {LOCATION_LABELS[location]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <CategoryFilter
          onChange={(categories) =>
            setFilter('cat', categories.join(',').toLowerCase())
          }
          selected={filters.categories}
        />
        <Select
          onValueChange={(value) =>
            setFilter('sort', value === 'expiry' ? '' : value)
          }
          value={filters.sort}
        >
          <SelectTrigger
            aria-label="Sort"
            className="ml-auto rounded-md px-3 data-[size=default]:h-11"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" position="popper">
            {SORTS.map((sort) => (
              <SelectItem className="min-h-11" key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-1 flex-col gap-4 pb-4">{content}</div>

      <Button
        aria-label="Add item"
        ref={addButtonRef}
        className="sticky bottom-[calc(92px+env(safe-area-inset-bottom))] z-3 size-14 self-end rounded-full shadow-lg md:bottom-6"
        onClick={() => openAdd()}
      >
        <Plus className="size-6" />
      </Button>

      <ItemSheet
        fallbackFocusRef={addButtonRef}
        initialName={state?.name}
        item={editing}
        onClose={closeSheet}
        open={adding || editing !== undefined}
      />
    </div>
  )
}

import Dexie from 'dexie'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ScreenErrorBoundary } from '@/app/screen-error-boundary'
import { db } from '@/lib/db/db'
import { addDays, today } from '@/lib/domain/dates'
import { milk, pantryItem, rice } from '@/test/fixtures'
import { PantryScreen } from './pantry-screen'

function CurrentUrl() {
  const { pathname, search } = useLocation()
  return <output data-testid="url">{pathname + search}</output>
}

function renderPantry(url = '/pantry') {
  render(
    <MemoryRouter initialEntries={[url]}>
      <CurrentUrl />
      <Routes>
        <Route
          element={
            <ScreenErrorBoundary>
              <PantryScreen />
            </ScreenErrorBoundary>
          }
          path="/pantry/:id?"
        />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const url = () => screen.getByTestId('url').textContent
const rowNames = () =>
  screen.queryAllByRole('listitem').map((row) => row.textContent)
const nameField = () => screen.findByRole('combobox', { name: 'Name' })
const dateField = () => screen.getByLabelText('Expires')

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
  await db.catalog.bulkPut([milk, rice])
})

describe('list', () => {
  const seed = () =>
    db.items.bulkPut([
      pantryItem({ name: 'Yoghurt', expiresOn: '2026-12-30', catalogItemId: null }),
      pantryItem({ name: 'Milk', expiresOn: '2026-12-28' }),
      pantryItem({
        name: 'Basmati',
        category: 'GRAINS_PULSES',
        location: 'PANTRY',
        catalogItemId: 'rice',
      }),
    ])

  it('invites you to add something when empty', async () => {
    const user = renderPantry()
    await screen.findByRole('heading', { name: 'Your shelves are empty' })
    await user.click(screen.getAllByRole('button', { name: 'Add item' })[0]!)
    expect(await screen.findByRole('dialog', { name: 'Add item' })).toBeVisible()
  })

  it('keeps a search typed just before opening an item', async () => {
    await seed()
    const user = renderPantry()
    const row = await screen.findByRole('link', { name: /Yoghurt/ })
    const field = screen.getByRole('searchbox')
    await user.click(field)
    // One event for the whole text, so that the click beats the debounce.
    fireEvent.change(field, { target: { value: 'yog' } })
    await user.click(row)
    await screen.findByRole('dialog', { name: 'Edit item' })
    await user.keyboard('{Escape}')
    await waitFor(() => expect(url()).toBe('/pantry?q=yog'))
    expect(field).toHaveValue('yog')
  })

  it('groups by location, soonest expiry first', async () => {
    await seed()
    renderPantry()
    const fridge = await screen.findByRole('region', { name: 'Fridge' })
    expect(
      within(fridge)
        .getAllByRole('listitem')
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringContaining('Milk'),
      expect.stringContaining('Yoghurt'),
    ])
    expect(screen.getByRole('region', { name: 'Pantry' })).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Freezer' })).toBeNull()
  })

  it('searches aliases and keeps the query in the URL', async () => {
    await seed()
    const user = renderPantry()
    await user.type(await screen.findByRole('searchbox'), 'CHÁWAL')
    await waitFor(() =>
      expect(rowNames()).toEqual([expect.stringContaining('Basmati')]),
    )
    expect(new URLSearchParams(url()?.split('?')[1]).get('q')).toBe('CHÁWAL')
    expect(screen.getByRole('searchbox')).toHaveValue('CHÁWAL')
  })

  it('restores filters and sort from the URL', async () => {
    await seed()
    renderPantry('/pantry?loc=fridge&cat=dairy&sort=name')
    await waitFor(() =>
      expect(rowNames()).toEqual([
        expect.stringContaining('Milk'),
        expect.stringContaining('Yoghurt'),
      ]),
    )
    expect(screen.getByRole('radio', { name: 'Fridge' })).toBeChecked()
  })

  it('does not claim an item is missing when a filter hides it', async () => {
    await seed()
    const user = renderPantry('/pantry?q=milk&loc=freezer&sort=name')
    await screen.findByRole('heading', { name: 'Nothing matches these filters' })
    expect(screen.queryByRole('button', { name: /Add “/ })).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(await screen.findByRole('link', { name: /Milk/ })).toBeVisible()
    expect(url()).toBe('/pantry?q=milk&sort=name')
  })

  it('waits for a pause in typing before it updates the URL', async () => {
    await seed()
    renderPantry()
    fireEvent.change(await screen.findByRole('searchbox'), {
      target: { value: 'milk' },
    })
    expect(url()).toBe('/pantry')
    await waitFor(() => expect(url()).toBe('/pantry?q=milk'))
  })

  it('shows an error state when the database cannot be opened', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(db, 'open').mockImplementation(() =>
      Dexie.Promise.reject(new Error('blocked')),
    )
    renderPantry()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This screen didn’t load',
    )
    expect(screen.getByRole('button', { name: 'Reload' })).toBeVisible()
  })

  it('offers to add a search that finds nothing', async () => {
    await seed()
    const user = renderPantry('/pantry?q=paneer')
    await screen.findByRole('heading', { name: 'No “paneer” in your pantry' })
    await user.click(screen.getByRole('button', { name: 'Add “paneer”' }))
    expect(await nameField()).toHaveValue('paneer')
  })

  it('suggests catalog matches for the search it carries over', async () => {
    await db.items.put(pantryItem({ name: 'Eggs', catalogItemId: null }))
    const user = renderPantry('/pantry?q=chawal')
    await user.click(await screen.findByRole('button', { name: 'Add “chawal”' }))
    expect(
      await screen.findByRole('option', { name: /Basmati rice/ }),
    ).toBeVisible()
  })
})

describe('add sheet', () => {
  it('fills in the catalog defaults and saves', async () => {
    const user = renderPantry('/pantry?add=1')
    expect(await nameField()).toHaveFocus()
    await user.keyboard('dood')
    expect(screen.getByRole('option', { name: /Milk/ })).toBeVisible()
    await user.keyboard('{Enter}')

    expect(await nameField()).toHaveValue('Milk')
    expect(dateField()).toHaveValue(addDays(today(), 5))
    expect(
      screen.getByText('Suggested: 5 days in the fridge · USDA FoodKeeper'),
    ).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(url()).toBe('/pantry'))
    expect(await db.items.toArray()).toMatchObject([
      {
        name: 'Milk',
        category: 'DAIRY',
        location: 'FRIDGE',
        catalogItemId: 'milk',
        expiresOn: addDays(today(), 5),
      },
    ])
  })

  it('recalculates the date with the location until you change it', async () => {
    const user = renderPantry('/pantry?add=1')
    await user.type(await nameField(), 'milk{Enter}')
    const dialog = within(screen.getByRole('dialog'))

    await user.click(dialog.getByRole('radio', { name: 'Freezer' }))
    expect(dateField()).toHaveValue(addDays(today(), 90))

    await user.click(dialog.getByRole('button', { name: /\+3d/ }))
    await user.click(dialog.getByRole('radio', { name: 'Fridge' }))
    expect(dateField()).toHaveValue(addDays(today(), 3))
  })

  it('drops the catalog link when the name becomes something else', async () => {
    const user = renderPantry('/pantry?add=1')
    await user.type(await nameField(), 'rice{Enter}')
    expect(dateField()).toHaveValue(addDays(today(), 365))
    await user.clear(await nameField())
    await user.type(await nameField(), 'Dal')
    expect(dateField()).toHaveValue(addDays(today(), 7))
    expect(screen.queryByText(/Check the date/)).toBeNull()
    await user.tab()
    expect(screen.getByText(/Check the date/)).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(async () =>
      expect(await db.items.toArray()).toMatchObject([
        { name: 'Dal', category: 'OTHER', catalogItemId: null },
      ]),
    )
  })

  it('stays open for another, keeping the location', async () => {
    const user = renderPantry('/pantry?add=1')
    await user.type(await nameField(), 'rice{Enter}')
    await user.click(screen.getByRole('button', { name: 'Save & add another' }))

    expect(await screen.findByText('1 added')).toBeVisible()
    expect(await nameField()).toHaveValue('')
    expect(await nameField()).toHaveFocus()
    expect(
      within(screen.getByRole('dialog')).getByRole('radio', { name: 'Pantry' }),
    ).toBeChecked()

    await user.type(await nameField(), 'milk{Enter}')
    await user.click(screen.getByRole('button', { name: 'Save & add another' }))
    expect(await screen.findByText('2 added')).toBeVisible()
  })

  it('picks the highlighted suggestion with Enter', async () => {
    await db.catalog.put({ ...milk, id: 'milk-powder', name: 'Milk powder', aliases: [] })
    const user = renderPantry('/pantry?add=1')
    await user.type(await nameField(), 'milk{ArrowDown}{Enter}')
    expect(await nameField()).toHaveValue('Milk powder')
  })

  it('drops the guidance when the name only contains the picked one', async () => {
    const user = renderPantry('/pantry?add=1')
    await user.type(await nameField(), 'milk{Enter}')
    await user.type(await nameField(), 'shake')
    expect(dateField()).toHaveValue(addDays(today(), 7))
    expect(screen.queryByText(/^Suggested/)).toBeNull()
  })

  it('stores price, notes, unit and a category chosen by hand', async () => {
    const user = renderPantry('/pantry?add=1')
    const choose = async (field: string, option: string) => {
      screen.getByRole('combobox', { name: field }).focus()
      await user.keyboard('{Enter}')
      await user.click(await screen.findByRole('option', { name: option }))
    }
    await user.type(await nameField(), 'milk{Enter}')
    await choose('Unit', 'L')
    await user.click(screen.getByRole('button', { name: 'More' }))
    await choose('Category', 'Beverages')
    await user.type(screen.getByLabelText('Price'), '68.5')
    await user.type(screen.getByLabelText('Notes'), 'Top shelf')
    await user.clear(await nameField())
    await user.type(await nameField(), 'Oat drink')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(async () =>
      expect(await db.items.toArray()).toMatchObject([
        {
          name: 'Oat drink',
          unit: 'L',
          category: 'BEVERAGES',
          priceMinor: 6850,
          notes: 'Top shelf',
        },
      ]),
    )
  })

  it.each(['Save', 'Save & add another'])(
    'reports a failed "%s" and lets you retry',
    async (button) => {
      vi.spyOn(db.outbox, 'put').mockRejectedValueOnce(new Error('disk full'))
      const user = renderPantry('/pantry?add=1')
      await user.type(await nameField(), 'milk{Enter}')

      await user.click(screen.getByRole('button', { name: button }))
      expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t save')
      expect(await nameField()).toHaveValue('Milk')
      expect(await db.items.count()).toBe(0)

      await user.click(screen.getByRole('button', { name: button }))
      await waitFor(async () => expect(await db.items.count()).toBe(1))
      expect(screen.queryByRole('alert')).toBeNull()
    },
  )

  it.each(['Save', 'Save & add another'])(
    '"%s" reveals and focuses an invalid field under More',
    async (button) => {
      const user = renderPantry('/pantry?add=1')
      await user.type(await nameField(), 'milk{Enter}')
      await user.click(screen.getByRole('button', { name: 'More' }))
      await user.type(screen.getByLabelText('Price'), '1,234')
      await user.click(screen.getByRole('button', { name: 'More' }))

      await user.click(screen.getByRole('button', { name: button }))
      const price = screen.getByLabelText('Price')
      await waitFor(() => expect(price).toHaveFocus())
      expect(price).toHaveAccessibleDescription('Enter a valid price')
      expect(screen.getByRole('button', { name: 'More' })).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    },
  )

  it('moves a suggested date along when the day changes', async () => {
    renderPantry('/pantry?add=1')
    const user = userEvent.setup()
    await user.type(await nameField(), 'milk{Enter}')
    expect(dateField()).toHaveValue(addDays(today(), 5))

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    vi.useFakeTimers({ toFake: ['Date'], now: tomorrow })
    act(() => void window.dispatchEvent(new Event('focus')))
    expect(dateField()).toHaveValue(addDays(today(), 5))
  })

  it('explains what is wrong instead of saving', async () => {
    const user = renderPantry('/pantry?add=1')
    await nameField()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(await nameField()).toHaveAccessibleDescription('Enter a name')
    expect(await nameField()).toBeInvalid()
    expect(await db.items.count()).toBe(0)
  })

  it('closes the suggestions before the sheet on Escape', async () => {
    const user = renderPantry('/pantry?add=1')
    await user.type(await nameField(), 'mil')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByRole('dialog')).toBeVisible()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })
})

describe('edit sheet', () => {
  it('opens from the row, saves and returns focus', async () => {
    const item = pantryItem({ quantity: 2, initialQuantity: 2 })
    await db.items.put(item)
    const user = renderPantry('/pantry?sort=name')
    await user.click(await screen.findByRole('link', { name: /Milk/ }))

    expect(await screen.findByRole('dialog', { name: 'Edit item' })).toBeVisible()
    expect(url()).toBe(`/pantry/${item.id}?sort=name`)
    expect(
      screen.queryByRole('button', { name: 'Save & add another' }),
    ).toBeNull()
    expect(dateField()).toHaveValue(item.expiresOn)

    await user.click(screen.getByRole('button', { name: 'Decrease quantity' }))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(url()).toBe('/pantry?sort=name'))
    expect(await db.items.get(item.id)).toMatchObject({
      quantity: 1,
      initialQuantity: 2,
    })
    await waitFor(() =>
      expect(screen.getByRole('link', { name: /Milk/ })).toHaveFocus(),
    )
  })

  it('keeps the price, notes and chosen date when something else changes', async () => {
    const item = pantryItem({ priceMinor: 6850, notes: 'Top shelf' })
    await db.items.put(item)
    const user = renderPantry(`/pantry/${item.id}`)
    const dialog = within(await screen.findByRole('dialog'))
    await user.click(dialog.getByRole('button', { name: 'More' }))
    expect(dialog.getByLabelText('Price')).toHaveValue('68.50')
    expect(dialog.getByLabelText('Notes')).toHaveValue('Top shelf')

    await user.click(dialog.getByRole('radio', { name: 'Freezer' }))
    await user.click(dialog.getByRole('button', { name: 'Save' }))
    await waitFor(async () =>
      expect(await db.items.get(item.id)).toMatchObject({
        location: 'FREEZER',
        expiresOn: item.expiresOn,
        priceMinor: 6850,
        notes: 'Top shelf',
      }),
    )
  })
})

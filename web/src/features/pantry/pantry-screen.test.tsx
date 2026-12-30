import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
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
        <Route element={<PantryScreen />} path="/pantry/:id?" />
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

  it('offers to add a search that finds nothing', async () => {
    await seed()
    const user = renderPantry('/pantry?q=paneer')
    await screen.findByRole('heading', { name: 'No “paneer” in your pantry' })
    await user.click(screen.getByRole('button', { name: 'Add “paneer”' }))
    expect(await nameField()).toHaveValue('paneer')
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
    expect(dateField()).toHaveValue(addDays(today(), 7))
    expect(
      screen.getByText('Suggested: 7 days in the fridge · USDA FoodKeeper'),
    ).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(url()).toBe('/pantry'))
    expect(await db.items.toArray()).toMatchObject([
      {
        name: 'Milk',
        category: 'DAIRY',
        location: 'FRIDGE',
        catalogItemId: 'milk',
        expiresOn: addDays(today(), 7),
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
})

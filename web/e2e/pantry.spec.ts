import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Opens the pantry once the catalog has been stored on the device. */
async function openPantry(page: Page) {
  const catalog = page.waitForResponse('**/api/v1/catalog')
  await page.goto('/')
  const response = await catalog
  expect(response.status()).toBe(200)
  await response.finished()
  await page.getByRole('link', { name: 'Pantry' }).click()
  await expect(
    page.getByRole('heading', { name: 'Your shelves are empty' }),
  ).toBeVisible()
}

const nameField = (page: Page) => page.getByRole('combobox', { name: 'Name' })

async function pick(page: Page, text: string, option: string) {
  await nameField(page).fill(text)
  await page.getByRole('option', { name: option }).first().click()
  await expect(page.getByText(/^Suggested: \d+ days?/)).toBeVisible()
}

async function expectNoSeriousViolations(page: Page) {
  // Entry animations change contrast while they run.
  await page.evaluate(async () => {
    await Promise.allSettled(document.getAnimations().map((a) => a.finished))
  })
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(
    violations
      .filter(({ impact }) => impact === 'serious' || impact === 'critical')
      .map(({ id, nodes }) => ({ id, targets: nodes.map((n) => n.target) })),
  ).toEqual([])
}

test('FL1: a guest adds milk and finds it in the pantry', async ({ page }) => {
  await openPantry(page)
  await expect(page.getByLabel('Saved on this device')).toBeVisible()

  await page.getByRole('button', { name: 'Add item' }).first().click()
  await expect(nameField(page)).toBeFocused()
  await pick(page, 'mil', 'Milk')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  await expect(page.getByRole('dialog')).toBeHidden()
  const row = page
    .getByRole('region', { name: 'Fridge' })
    .getByRole('link', { name: /Milk/ })
  await expect(row).toBeVisible()

  const revalidation = page.waitForResponse('**/api/v1/catalog')
  await page.reload()
  await expect(row).toBeVisible()
  expect((await revalidation).status()).toBe(304)
})

test('FL2: five items in a row with Save & add another', async ({ page }) => {
  await openPantry(page)
  await page.getByRole('button', { name: 'Add item' }).first().click()
  for (let count = 1; count <= 5; count++) {
    await pick(page, 'mil', 'Milk')
    await page.getByRole('button', { name: 'Save & add another' }).click()
    await expect(page.getByText(`${count} added`)).toBeVisible()
    await expect(nameField(page)).toBeFocused()
  }
  await page.goBack()
  await expect(page.getByRole('dialog')).toBeHidden()
  // Every item has the catalog date, not the 7-day default.
  await expect(page.getByRole('link', { name: /Milk.*5 days/ })).toHaveCount(5)
})

test('saving twice in quick succession adds one item', async ({ page }) => {
  await openPantry(page)
  await page.getByRole('button', { name: 'Add item' }).first().click()
  await nameField(page).fill('Zed')
  // Clicks again as soon as the sheet starts to close, while it is still visible.
  await page
    .getByRole('button', { name: 'Save', exact: true })
    .evaluate((button: HTMLButtonElement) => {
      const dialog = button.closest('[role="dialog"]')
      if (!dialog) throw new Error('No dialog')
      const closing = new Promise<void>((resolve) => {
        new MutationObserver((_, observer) => {
          if (dialog.getAttribute('data-state') !== 'closed') return
          observer.disconnect()
          button.click()
          resolve()
        }).observe(dialog, { attributeFilter: ['data-state'] })
      })
      button.click()
      return closing
    })

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page).toHaveURL(/\/pantry$/)
  await expect(page.getByRole('link', { name: /Zed/ })).toHaveCount(1)
})

test('a closed sheet reopened with Forward works again', async ({ page }) => {
  await openPantry(page)
  const dialog = page.getByRole('dialog')
  const save = page.getByRole('button', { name: 'Save', exact: true })
  await page.getByRole('button', { name: 'Add item' }).first().click()
  await nameField(page).fill('First')
  await save.click()
  await expect(dialog).toBeHidden()

  await page.goForward()
  await expect(nameField(page)).toHaveValue('')
  await nameField(page).fill('Second')
  await save.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('link', { name: /First|Second/ })).toHaveCount(2)

  await page.getByRole('link', { name: /First/ }).click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.goForward()
  await expect(page.getByRole('dialog', { name: 'Edit item' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/\/pantry$/)
})

test('Add item works while the last sheet is still closing', async ({
  page,
}) => {
  await openPantry(page)
  await page.getByRole('button', { name: 'Add item' }).first().click()
  await nameField(page).fill('First')
  // Reopens between the end of the backdrop's exit and the end of the sheet's.
  await page
    .getByRole('button', { name: 'Save', exact: true })
    .evaluate((button: HTMLButtonElement) => {
      const dialog = button.closest('[role="dialog"]')
      const add = document.querySelector<HTMLElement>(
        'button[aria-label="Add item"]',
      )
      if (!dialog || !add) throw new Error('No dialog or Add button')
      const reopened = new Promise<void>((resolve) => {
        new MutationObserver((_, observer) => {
          if (dialog.getAttribute('data-state') !== 'closed') return
          observer.disconnect()
          setTimeout(() => {
            add.click()
            resolve()
          }, 160)
        }).observe(dialog, { attributeFilter: ['data-state'] })
      })
      button.click()
      return reopened
    })

  await expect(nameField(page)).toHaveValue('')
  await expect(nameField(page)).toBeFocused()
  await nameField(page).fill('Second')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('link', { name: /First|Second/ })).toHaveCount(2)
})

test('filters, sorting and search survive a reload', async ({ page }) => {
  await openPantry(page)
  await page.getByRole('button', { name: 'Add item' }).first().click()
  for (const [text, option] of [
    ['mil', 'Milk'],
    ['pane', 'Paneer'],
    ['spin', 'Spinach'],
    ['basm', 'White rice'],
  ] as const) {
    await pick(page, text, option)
    await page.getByRole('button', { name: 'Save & add another' }).click()
    await expect(nameField(page)).toHaveValue('')
  }
  await page.goBack()
  const rows = page.getByRole('main').getByRole('listitem')
  await expect(rows).toHaveCount(4)

  await page.getByRole('radio', { name: 'Fridge' }).click()
  await expect(rows).toHaveCount(3)
  await page.getByRole('button', { name: 'Category' }).click()
  await page.getByRole('checkbox', { name: 'Dairy' }).click()
  await page.keyboard.press('Escape')
  await expect(rows).toHaveCount(2)
  await page.getByRole('combobox', { name: 'Sort' }).click()
  await page.getByRole('option', { name: 'Name' }).click()
  await expect(rows).toHaveText([/Milk/, /Paneer/])
  await page.getByRole('searchbox').fill('pan')
  await expect(rows).toHaveText([/Paneer/])

  await page.reload()
  await expect(rows).toHaveText([/Paneer/])
  await expect(page.getByRole('radio', { name: 'Fridge' })).toBeChecked()
  await expect(page.getByRole('button', { name: /Category 1/ })).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Sort' })).toHaveText('Name')
  await expect(page.getByRole('searchbox')).toHaveValue('pan')

  // Filters replace the history entry, so Back leaves the screen.
  await page.goBack()
  await expect(page).toHaveURL(/\/today$/)
})

test('adding, editing and searching work offline', async ({
  page,
  context,
}) => {
  await openPantry(page)
  await context.setOffline(true)

  await page.getByRole('button', { name: 'Add item' }).first().click()
  await pick(page, 'doodh', 'Milk')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  await page.getByRole('link', { name: /Milk/ }).click()
  await expect(page.getByRole('dialog', { name: 'Edit item' })).toBeVisible()
  // The open dialog hides the navigation from the accessibility tree.
  await expect(
    page.locator('a[aria-label="Pantry"][aria-current="page"]:visible'),
  ).toHaveCount(1)
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('link', { name: /Milk 2 pcs/ })).toBeVisible()

  await page.getByRole('searchbox').fill('paneer')
  await expect(page).toHaveURL(/\?q=paneer$/)
  await page.getByRole('button', { name: 'Add “paneer”' }).click()
  await expect(nameField(page)).toHaveValue('paneer')
})

test('explains when the browser blocks storage', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('Storage is blocked', 'SecurityError')
    }
  })
  await page.goto('/pantry')
  await expect(page.getByRole('alert')).toContainText('This screen didn’t load')
  await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible()
  await expect(page.getByLabel('Saved on this device')).toHaveCount(0)
  // The rest of the app keeps working.
  await page.getByRole('link', { name: 'Today' }).click()
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no serious accessibility issues (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme })
    await openPantry(page)
    await expectNoSeriousViolations(page)

    await page.getByRole('button', { name: 'Add item' }).first().click()
    await nameField(page).fill('mil')
    await expect(page.getByRole('listbox')).toBeVisible()
    await expectNoSeriousViolations(page)

    await page.getByRole('option', { name: 'Milk' }).first().click()
    await page.getByRole('button', { name: 'More' }).click()
    await expectNoSeriousViolations(page)

    // One item in each freshness state.
    for (const days of [-2, 0, 2, 30]) {
      await nameField(page).fill(`Item ${days}`)
      const date = new Date()
      date.setDate(date.getDate() + days)
      await page.getByLabel('Expires').fill(date.toLocaleDateString('en-CA'))
      await page.getByRole('button', { name: 'Save & add another' }).click()
      await expect(nameField(page)).toHaveValue('')
    }
    await page.goBack()
    await expect(page.getByText('Expired 2 days ago')).toBeVisible()
    await expectNoSeriousViolations(page)
  })
}

import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Opens the pantry once the catalog has been stored on the device. */
async function openPantry(page: Page) {
  const catalog = page.waitForResponse('**/api/v1/catalog')
  await page.goto('/')
  expect((await catalog).status()).toBe(200)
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

  await page.reload()
  await expect(row).toBeVisible()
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
  await expect(page.getByRole('link', { name: /Milk/ })).toHaveCount(5)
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
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('link', { name: /Milk 2 pcs/ })).toBeVisible()

  await page.getByRole('searchbox').fill('paneer')
  await expect(page).toHaveURL(/\?q=paneer$/)
  await page.getByRole('button', { name: 'Add “paneer”' }).click()
  await expect(nameField(page)).toHaveValue('paneer')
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

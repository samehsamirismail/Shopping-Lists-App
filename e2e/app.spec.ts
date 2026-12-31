import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const box = (page: Page) => page.getByRole('textbox', { name: 'Add an item' })

async function add(page: Page, line: string) {
  await box(page).fill(line)
  await box(page).press('Enter')
}

async function start(page: Page, budget = '100') {
  await page.goto('/')
  await page.getByRole('button', { name: 'Make my first list' }).click()
  await page.getByLabel('Budget for this list').fill(budget)
  await page.getByRole('button', { name: 'Create list' }).click()
  await expect(box(page)).toBeVisible()
}

async function checkPage(page: Page) {
  // Wait for entry animations, which briefly lower contrast.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((a) => a.finished)))
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(extra, 'page must not scroll sideways').toBeLessThanOrEqual(0)
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => { throw error })
  page.on('console', (message) => { if (message.type() === 'error') throw new Error(message.text()) })
})

test('plan, shop, finish and start the next week', async ({ page }) => {
  await start(page)
  await add(page, 'Milk 2 x 11.50')
  await add(page, 'Basmati rice 5 kg 45')
  await expect(page.getByRole('heading', { name: 'Dairy and eggs' })).toBeVisible()
  const budget = page.getByRole('region', { name: 'Budget' })
  await expect(budget).toContainText('SAR 32.00')
  await expect(budget).toContainText('68.00')

  // Going over budget asks first. Leaving it out keeps the total.
  await add(page, 'Sunflower oil 40')
  await expect(page.getByRole('dialog', { name: 'This takes you SAR 8.00 over' })).toBeVisible()
  await page.getByRole('button', { name: 'Leave out for now' }).click()
  await expect(budget).toContainText('SAR 32.00')
  await expect(page.getByText('Your budget ends here')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Put back' })).toBeVisible()

  await page.getByRole('button', { name: 'Start shopping' }).click()
  await expect(page.getByText('Sunflower oil')).toHaveCount(0)
  await page.getByText('Milk', { exact: true }).click()
  await expect(budget).toContainText('SAR 77.00')

  // Correct a price in the shop.
  await page.getByRole('button', { name: 'Edit price of Basmati rice 5 kg' }).click()
  await page.getByLabel('Price for one').fill('50')
  await page.getByRole('button', { name: 'Save item' }).click()
  await page.getByText('Basmati rice 5 kg').click()
  await expect(page.getByText('Everything on your list is checked off')).toBeVisible()
  await page.getByRole('button', { name: 'Finish shopping' }).click()

  await expect(page.getByRole('heading', { name: 'You spent SAR 73.00' })).toBeVisible()
  await expect(page.getByText('SAR 27.00 under your budget')).toBeVisible()
  await expect(page.getByRole('definition').nth(1)).toHaveText('68.00')

  await page.getByRole('button', { name: 'Start the next list from this one' }).click()
  await page.getByRole('button', { name: 'Create list' }).click()
  await expect(page.getByText('50.00', { exact: true })).toBeVisible()
})

test('edit, remove and undo', async ({ page }) => {
  await start(page)
  await add(page, 'Bread')
  await expect(page.getByText('1 item needs a price')).toBeVisible()
  await expect(page.getByText('Total is incomplete')).toBeVisible()
  await expect(page.getByText('Within budget')).toHaveCount(0)

  await page.getByRole('button', { name: 'Add price for Bread' }).click()
  await page.getByLabel('Price for one').fill('abc')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('Enter an amount from 0')).toBeVisible()
  await page.getByLabel('Price for one').fill('7.5')
  await page.getByRole('button', { name: 'More' }).click()
  await page.getByLabel('Category').selectOption('Other')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('15.00', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Other' })).toBeVisible()

  await page.getByRole('button', { name: /^Bread/ }).click()
  await page.getByRole('button', { name: 'Remove item' }).click()
  await expect(page.getByText('Your list is empty')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Bread/ })).toBeVisible()

  await page.getByRole('button', { name: 'Edit list' }).click()
  await page.getByRole('button', { name: 'Delete list' }).click()
  await expect(page.getByText('No lists yet')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('link', { name: /Week of/ })).toBeVisible()
})

test('pastes a whole list', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await start(page)
  await page.evaluate(() => navigator.clipboard.writeText('- Milk 11.50\n- Eggs 18\n\n[ ] Bread 6'))
  await box(page).focus()
  await page.keyboard.press('ControlOrMeta+V')
  await expect(page.getByText('3 items added')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Budget' })).toContainText('35.50')
})

test('keeps lists after closing, and opens offline', async ({ page, context }) => {
  await start(page)
  await add(page, 'Milk 11.50')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: /^Milk/ })).toBeVisible()
  await add(page, 'Eggs 18')
  await page.reload()
  await expect(page.getByRole('button', { name: /^Eggs/ })).toBeVisible()
})

test('backup, delete and restore', async ({ page }) => {
  await start(page)
  await add(page, 'Milk 11.50')
  await page.goto('/#/settings')
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download a backup' }).click()
  const file = await (await waiting).path()
  await page.getByRole('button', { name: 'Delete all my data' }).click()
  await page.getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByText('Everything was deleted')).toBeVisible()

  const input = page.locator('input[type=file]')
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(page.getByText('Nothing was changed')).toBeVisible()
  await input.setInputFiles(file)
  await page.getByRole('button', { name: 'Replace my lists' }).click()
  await page.goto('/#/lists')
  await expect(page.getByRole('link', { name: /Week of/ })).toContainText('SAR 11.50')
})

test('shows typed text as text, never as HTML', async ({ page }) => {
  await start(page)
  await add(page, '<img src=x onerror=alert(1)>')
  await expect(page.getByText('<img src=x onerror=alert(1)>').first()).toBeVisible()
  await expect(page.locator('main img')).toHaveCount(0)
})

test('says so when saved data is damaged', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('grocery-budget', '{broken'))
  await page.goto('/')
  await expect(page.getByText("Your saved lists couldn't be read")).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('grocery-budget-damaged'))).toBe('{broken')
})

for (const language of ['English', 'العربية']) {
  test(`every screen is accessible in ${language}`, async ({ page }) => {
    const ar = language !== 'English'
    await page.goto('/')
    await page.getByRole('radio', { name: language }).check()
    await expect(page.locator('html')).toHaveAttribute('dir', ar ? 'rtl' : 'ltr')
    await checkPage(page)
    await page.getByRole('button', { name: ar ? 'إنشاء قائمتي الأولى' : 'Make my first list' }).click()
    await checkPage(page)
    await page.locator('dialog input').nth(1).fill('50')
    await page.locator('dialog button.button').click()
    await checkPage(page)
    const input = page.locator('.quick-add input')
    for (const line of ['Milk 2 x 11.50', 'Rice ~20', 'Bread']) {
      await input.fill(line)
      await input.press('Enter')
    }
    await input.fill('Oil 60')
    await input.press('Enter')
    await checkPage(page)
    await page.locator('dialog .outlined').click() // Add anyway
    await input.blur()
    await checkPage(page)
    await page.locator('.row-main').first().click()
    await checkPage(page)
    await page.keyboard.press('Escape')
    await page.locator('.start').click()
    await page.locator('.shopping .row-main').first().click()
    await checkPage(page)
    await page.locator('.bottom .button').click()
    await page.locator('dialog .button').first().click()
    await checkPage(page)
    await page.goto('/#/lists')
    await checkPage(page)
    await page.goto('/#/settings')
    await checkPage(page)
    // Narrow phone with text at 200%. The low height triggers the same rule as large text set in the browser.
    await page.setViewportSize({ width: 320, height: 470 })
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const fits = async (where: string) =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), where).toBeLessThanOrEqual(0)
    for (const path of ['/#/about', '/#/lists', '/#/settings']) {
      await page.goto(path)
      await fits(path)
    }
    await page.goto('/#/lists')
    await page.locator('.list-link').click()
    await fits('summary')
    await page.locator('.bottom .text-button').click()
    await expect(page.locator('.quick-add')).toBeVisible()
    await fits('list')
    await page.locator('.row-main').first().click()
    await fits('item sheet')
    expect(await page.locator('dialog').evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0)
    await page.keyboard.press('Escape')
    await page.locator('.start').click()
    await expect(page.locator('.shopping').first()).toBeVisible()
    await fits('shopping')
  })
}

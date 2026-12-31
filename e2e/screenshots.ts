// Makes the pictures used in README.md: npm run screenshots
import { expect, test, type Browser, type Page } from '@playwright/test'

const DAY = 24 * 60 * 60 * 1000

function sample(language: 'en' | 'ar') {
  const now = Date.now()
  const names = language === 'en'
    ? ['Tomatoes', 'Bananas', 'Chicken breast, 900 g', 'Full fat milk, 2 L', 'Eggs, 30 pack', 'Arabic bread', 'Basmati rice, 5 kg', 'Orange juice, 1 L', 'Sunflower oil, 1.5 L']
    : ['طماطم', 'موز', 'صدور دجاج، 900 جم', 'حليب كامل الدسم، 2 لتر', 'بيض، 30 حبة', 'خبز عربي', 'أرز بسمتي، 5 كجم', 'عصير برتقال، 1 لتر', 'زيت دوار الشمس، 1.5 لتر']
  const rows: [string, 'each' | 'kg', number, number, boolean, boolean][] = [
    ['produce', 'kg', 1500, 595, false, false], ['produce', 'kg', 1000, 650, false, false], ['meat', 'each', 1000, 2995, false, false],
    ['dairy', 'each', 2000, 1150, false, false], ['dairy', 'each', 1000, 1895, true, false], ['bakery', 'each', 2000, 300, false, false],
    ['grains', 'each', 1000, 4995, false, false], ['drinks', 'each', 1000, 1050, true, false], ['pantry', 'each', 1000, 2150, false, true],
  ]
  const items = rows.map(([category, unit, qty, price, guess, left], i) => ({
    id: `i${i}`, name: names[i]!, category, unit, qty, price, guess, left, checked: false, priceDate: now - 7 * DAY,
  }))
  const list = (id: string, name: string, extra: object = {}) => ({
    id, name, budget: 17000, createdAt: now, startedAt: null, plannedTotal: null, finishedAt: null, items, ...extra,
  })
  const [week, last] = language === 'en' ? ['This week', 'Last week'] : ['هذا الأسبوع', 'الأسبوع الماضي']
  const known = Object.fromEntries(items.map(({ name, category, unit, price, guess, priceDate }) => [name.toLowerCase(), { name, category, unit, price, guess, priceDate }]))
  return {
    version: 1, settings: { language, defaultBudget: 17000 }, known,
    lists: [
      list('a', week!),
      list('b', last!, { startedAt: now, plannedTotal: 15988, finishedAt: now, items: items.map((i) => ({ ...i, checked: !i.left })) }),
    ],
  }
}

async function open(browser: Browser, size: [number, number], language: 'en' | 'ar' | null): Promise<Page> {
  const page = await browser.newPage({ baseURL: 'http://localhost:4173', viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 2, locale: 'en-GB' })
  if (language) {
    await page.addInitScript((state) => localStorage.setItem('grocery-budget', state), JSON.stringify(sample(language)))
  }
  return page
}

const shot = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `docs/screenshots/${name}.png` })
}

const PHONE: [number, number] = [390, 844]
const DESKTOP: [number, number] = [1280, 800]

test('screenshots', async ({ browser }) => {
  test.setTimeout(90_000)
  for (const [name, size] of [['home-desktop', DESKTOP], ['home-phone', PHONE]] as const) {
    const page = await open(browser, size, null)
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await shot(page, name)
  }

  const desk = await open(browser, DESKTOP, 'en')
  await desk.goto('/#/list/a')
  await shot(desk, 'list-desktop')

  const phone = await open(browser, PHONE, 'en')
  await phone.goto('/#/lists')
  await shot(phone, 'lists-phone')
  await phone.goto('/#/list/a')
  await shot(phone, 'list-phone')
  await phone.getByRole('button', { name: /^Full fat milk/ }).click()
  await shot(phone, 'edit-phone')
  await phone.keyboard.press('Escape')
  await phone.getByRole('textbox', { name: 'Add an item' }).fill('Coffee 250 g 32')
  await phone.keyboard.press('Enter')
  await shot(phone, 'over-budget-phone')
  await phone.getByRole('button', { name: 'Cancel' }).click()
  await phone.getByRole('button', { name: 'Start shopping' }).click()
  for (const name of ['Tomatoes', 'Bananas', 'Full fat milk, 2 L']) await phone.getByText(name, { exact: true }).click()
  await shot(phone, 'shopping-phone')
  await phone.goto('/#/list/b/done')
  await shot(phone, 'summary-phone')

  const arabic = await open(browser, PHONE, 'ar')
  await arabic.goto('/#/list/a')
  await shot(arabic, 'list-arabic')
})

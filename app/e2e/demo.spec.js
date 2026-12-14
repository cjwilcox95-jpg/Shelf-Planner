// The everyday actions of the app, tested on the made-up demo products that come with it
// (public/demo-catalog.json), so these tests run on any computer: no private store data is needed.
// Remake the demo file with:  node scripts/make-demo-catalog.mjs
// The demo "Ketchup Mustard" set: 5 shelves of 4 ft (Shelf 5 is the top), 3 products off the shelf.
import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import { checkDigit } from '../src/lib/upc.js'

const CATALOG = path.resolve('public/demo-catalog.json')
const demo = JSON.parse(fs.readFileSync(CATALOG, 'utf8'))

const rows = (page) => page.getByTestId('shelf-row') // top shelf first
const openRow = (page) => page.locator('.frow.open')
const done = (page) => page.getByRole('button', { name: 'Done' }).click()
/** Wait until every change is really written to the phone's storage (the app marks the page while it is writing). */
const saved = (page) => expect(page.locator('html[data-saving]')).toHaveCount(0)

/** Open the app the way a new person does: try the demo, read the welcome, close it. */
async function loadData(page) {
  await page.goto('./')
  await page.getByTestId('try-demo').click()
  await expect(page.getByRole('dialog', { name: 'Welcome' })).toBeVisible()
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByTestId('status-pill')).toBeVisible()
}
/** Product names on shelf n (1 = bottom), left to right, read from the drawing. */
async function shelfNames(page, n) {
  const total = await rows(page).count()
  return rows(page).nth(total - n).getByTestId('tile').evaluateAll((els) => els.map((e) => e.dataset.name))
}
/** Wait until the drawing window has finished gliding to the shelf. */
async function settled(page) {
  let last = null
  await expect.poll(async () => {
    const now = await page.getByTestId('d-window').evaluate((el) => `${el.scrollTop}|${el.clientHeight}`)
    const same = now === last
    last = now
    return same
  }, { intervals: [150, 150, 150, 200, 300] }).toBe(true)
}
/** Back to the whole set (if zoomed in to a shelf). */
async function wholeSet(page) {
  if (await page.getByTestId('whole-set').count()) await page.getByTestId('whole-set').click()
  await expect(page.getByTestId('whole-hint')).toBeVisible()
}
/** Zoom in to shelf n by tapping its board in the whole set. */
async function openShelf(page, n) {
  await wholeSet(page)
  const total = await rows(page).count()
  await rows(page).nth(total - n).getByTestId('board-label').first().click()
  await expect(page.getByTestId('focus-name')).toContainText(`Shelf ${n}`)
  await settled(page)
}
/** Tap product k of row r (top row = 0) in the whole set: zooms in with its row open. */
async function openProduct(page, r, k) {
  await wholeSet(page)
  await rows(page).nth(r).getByTestId('tile').nth(k).click()
  await expect(openRow(page)).toBeVisible()
  await settled(page)
}
/** What is off the shelf (opens and closes that list). */
async function trayNames(page) {
  await page.getByTestId('status-pill').click()
  if (!(await page.getByTestId('status-tray').count())) { await done(page); return [] }
  await page.getByTestId('status-tray').click()
  const names = await page.getByTestId('tray').locator('.row-name').allInnerTexts()
  await done(page)
  return names
}
const center = async (loc) => {
  const b = await loc.boundingBox()
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}
/** A real finger: press, hold, slide, lift (Chrome DevTools touch events). */
async function fingerDrag(page, from, to, { hold = 650, steps = 16 } = {}) {
  const cdp = await page.context().newCDPSession(page)
  const pt = (x, y) => ({ touchPoints: [{ x: Math.round(x), y: Math.round(y) }] })
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', ...pt(from.x, from.y) })
  await page.waitForTimeout(hold)
  for (let i = 1; i <= steps; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove', ...pt(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps),
    })
    await page.waitForTimeout(20)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}
async function drag(page, info, from, to) {
  if (info.project.name === 'phone') return fingerDrag(page, from, to)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 14 })
  await page.mouse.up()
}

test('first run: the whole set shows; tapping a shelf opens it; the buttons step up, down and back out', async ({ page }) => {
  await loadData(page)
  await expect(page.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03)')
  await expect(page.getByTestId('section-status')).toHaveText('Everything fits')
  await expect(rows(page)).toHaveCount(5)
  await expect(page.getByTestId('whole-hint')).toBeVisible()
  await expect(page.getByTestId('switcher')).toHaveCount(0) // the shelf buttons only show on a shelf
  await openShelf(page, 3)
  await expect(page.getByTestId('whole-hint')).toHaveCount(0)
  await page.getByTestId('shelf-up').click()
  await expect(page.getByTestId('focus-name')).toHaveText('Shelf 4')
  await page.getByTestId('shelf-down').click()
  await page.getByTestId('shelf-down').click()
  await expect(page.getByTestId('focus-name')).toHaveText('Shelf 2')
  await page.getByTestId('shelf-down').click()
  await expect(page.getByTestId('shelf-down')).toBeDisabled() // the bottom shelf
  await page.getByTestId('whole-set').click()
  await expect(page.getByTestId('whole-hint')).toBeVisible()
})

test('facings, OVER on one shelf, undo and redo, and it survives a reload', async ({ page }) => {
  await loadData(page)
  await openProduct(page, 0, 0)
  const facings = openRow(page).getByTestId('row-facings')
  const start = Number(await facings.innerText())
  for (let i = 0; i < 12; i++) await openRow(page).getByRole('button', { name: 'One more facing' }).click()
  await expect(facings).toHaveText(String(start + 12))
  await expect(page.getByTestId('focus-left')).toContainText('in over')
  await expect(page.getByTestId('section-status')).toHaveText('1 shelf over')
  await page.getByTestId('undo').click()
  await expect(facings).toHaveText(String(start + 11))
  await page.getByTestId('open-tools').click()
  await page.getByTestId('redo').click()
  await expect(facings).toHaveText(String(start + 12))
  await saved(page)
  await page.reload()
  await expect(page.getByTestId('section-status')).toHaveText('1 shelf over')
})

test('arrows move a product along a shelf and down a shelf; Details > Move puts it where you tap', async ({ page }) => {
  await loadData(page)
  const top = await shelfNames(page, 5)
  const four = await shelfNames(page, 4)
  await openProduct(page, 0, 0)
  await openRow(page).getByRole('button', { name: 'Move right' }).click()
  expect((await shelfNames(page, 5)).slice(0, 2)).toEqual([top[1], top[0]])
  await expect(openRow(page).getByRole('button', { name: 'Move up a shelf' })).toBeDisabled() // already on the top shelf
  await openRow(page).getByRole('button', { name: 'Move down a shelf' }).click()
  await expect(page.getByTestId('focus-name')).toHaveText('Shelf 4') // the screen follows the product
  await expect(page.locator('.toast')).toContainText('Moved to Shelf 4')
  const fourAfter = await shelfNames(page, 4)
  expect(fourAfter).toHaveLength(four.length + 1)
  expect(fourAfter[1]).toBe(top[0]) // the same spot it had above
  // Details > Move, then tap the shelf near its right end: it goes to the end of that shelf
  await openRow(page).getByTestId('details').click()
  await expect(page.getByRole('dialog', { name: 'Product details' })).toBeVisible()
  await page.getByTestId('move-item').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByText('Tap a shelf where it should go.')).toBeVisible()
  await settled(page)
  const box = await rows(page).nth(1).locator('.shelf-canvas').boundingBox()
  await page.mouse.click(box.x + box.width - 12, box.y + box.height / 2)
  expect((await shelfNames(page, 4)).at(-1)).toBe(top[0])
})

test('take off, the off-the-shelf list, put back, delete, and Undo on the message', async ({ page }) => {
  await loadData(page)
  const top = await shelfNames(page, 5)
  expect(await trayNames(page)).toHaveLength(3)
  await openProduct(page, 0, 1)
  await openRow(page).getByRole('button', { name: 'Take off' }).click()
  expect(await shelfNames(page, 5)).toHaveLength(top.length - 1)
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click()
  expect(await shelfNames(page, 5)).toEqual(top)
  await openProduct(page, 0, 1)
  await openRow(page).getByRole('button', { name: 'Take off' }).click()
  expect(await trayNames(page)).toHaveLength(4)
  // put it on shelf 2: open that shelf, then the off-the-shelf list
  await openShelf(page, 2)
  const two = await shelfNames(page, 2)
  await page.getByTestId('open-tray').click()
  await page.getByTestId('tray').getByTestId('tray-row').first().getByRole('button', { name: /^Put on Shelf 2/ }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0) // the list closes so you see it land
  expect((await shelfNames(page, 2)).at(-1)).toBe(top[1])
  expect(await shelfNames(page, 2)).toHaveLength(two.length + 1)
  // delete one for good from the off-the-shelf list
  await page.getByTestId('open-tray').click()
  await page.getByTestId('tray').getByRole('button', { name: /^Delete / }).first().click()
  await done(page)
  expect(await trayNames(page)).toHaveLength(2)
})

test('add by name and by UPC to the shelf you are on; scan button; an empty space you can widen', async ({ page }) => {
  await loadData(page)
  await openShelf(page, 1)
  const before = await shelfNames(page, 1)
  await page.getByTestId('open-add').click()
  await expect(page.getByRole('dialog', { name: 'Add to Shelf 1 (bottom)' })).toBeVisible()
  const input = page.getByTestId('search-input')
  await input.fill('mayo copper')
  await expect(page.locator('.results .row-name').first()).toHaveText('Copper Pot Mayo Real')
  await input.fill('ketchup sunnyvale 64')
  await expect(page.locator('.results li').first()).toContainText('in this plan: Shelf 1 (bottom)')
  const mayo = demo.items.find((i) => i.description === 'COPPER POT MAYO REAL' && i.size === '30 OZ')
  await input.fill(mayo.upc.slice(1, 11))
  await expect(page.locator('.results li')).toHaveCount(1)
  await page.getByTestId('add-result').click()
  await expect(page.locator('.toast')).toContainText('Added to Shelf 1')
  expect((await shelfNames(page, 1)).at(-1)).toBe('COPPER POT MAYO REAL')
  expect(await shelfNames(page, 1)).toHaveLength(before.length + 1)
  // the scan button beside the search box opens the scanner
  await page.getByTestId('open-add').click()
  await page.getByTestId('open-scan').click()
  await expect(page.getByRole('dialog', { name: 'Scan a barcode' })).toBeVisible()
  await done(page)
  // an empty space: 2 in to start, then wider
  await page.getByTestId('open-add').click()
  await page.getByTestId('add-gap').click()
  await expect(page.locator('.toast')).toContainText('Empty space added')
  const gapRow = page.locator('.frow.is-gap')
  await expect(gapRow.getByTestId('gap-width')).toHaveText('2')
  await gapRow.getByRole('button', { name: 'Half an inch wider' }).click()
  await expect(gapRow.getByTestId('gap-width')).toHaveText('2.5')
})

test('details: one panel with the facts, stacking, a real size that sticks, and no duplicate buttons', async ({ page }) => {
  await loadData(page)
  await openProduct(page, 1, 0) // shelf 4
  const name = await openRow(page).locator('.row-name').innerText()
  await expect(openRow(page).locator('.row-sub')).toContainText('~') // a guessed size
  await openRow(page).getByTestId('details').click()
  const panel = page.getByTestId('selected-panel')
  await expect(panel).toContainText(name)
  await expect(panel).toContainText('Size from')
  await expect(panel.locator('button')).toHaveText(['−', '+', 'Edit size', 'Move']) // nothing the row already offers
  await panel.getByRole('button', { name: 'Stack one more high' }).click()
  await expect(panel.getByTestId('high')).toHaveText('2 high')
  // a real size, typed from a tape
  await panel.getByTestId('edit-size').click()
  await expect(page.getByRole('dialog', { name: 'Size & notes' })).toBeVisible()
  await expect(page.getByTestId('src-w')).toHaveValue('auto')
  await page.getByTestId('size-w').fill('4')
  await expect(page.getByTestId('src-w')).toHaveValue('measured') // typing a number marks it measured
  await page.getByTestId('size-h').fill('9 1/2')
  await page.getByTestId('size-d').fill('2.5')
  await page.getByTestId('save-size').click()
  await expect(page.locator('.toast')).toContainText('Size saved')
  await expect(panel.getByTestId('detail-width')).toHaveText('2 × 4 in = 8 in wide') // the details are back, with the new size (2 facings)
  await expect(panel).toContainText('measured')
  await done(page)
  await expect(openRow(page).locator('.row-sub')).not.toContainText('~')
  await expect(openRow(page).locator('.row-sub')).toContainText('2 high')
  await saved(page)
  await page.reload()
  await openProduct(page, 1, 0)
  await expect(openRow(page).locator('.row-sub')).not.toContainText('~')
  // back to the guess
  await openRow(page).getByTestId('details').click()
  await page.getByTestId('edit-size').click()
  for (const k of ['w', 'h', 'd']) await page.getByTestId(`src-${k}`).selectOption('auto')
  await page.getByTestId('save-size').click()
  await done(page)
  await expect(openRow(page).locator('.row-sub')).toContainText('~')
})

test('shelf size for one shelf or all, add and remove a shelf', async ({ page }) => {
  await loadData(page)
  await openShelf(page, 3)
  await page.getByTestId('open-shelf').click()
  const sheet = page.getByRole('dialog', { name: 'Shelf 3 size' })
  await expect(sheet.getByRole('button')).toHaveCount(16) // Done, 11 size chips, Save, add top, add bottom, remove
  await page.getByTestId('field-widthIn').fill('20')
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByTestId('focus-left')).toContainText('in over of 20')
  await expect(page.getByTestId('section-status')).toHaveText('1 shelf over')
  await page.getByTestId('open-shelf').click()
  await page.getByTestId('field-widthIn').fill('96')
  await page.getByLabel('Use these sizes for every shelf in this section').check()
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.toast')).toContainText('Every shelf updated')
  // no shelf is over now; the room above every shelf became shelf 3's 10 in, so the tall bottles are flagged instead
  await expect(page.getByTestId('section-status')).toHaveText(/^\d+ to check$/)
  await page.getByTestId('open-shelf').click()
  await page.getByRole('button', { name: 'Add a shelf on top' }).click()
  await wholeSet(page)
  await expect(rows(page)).toHaveCount(6)
  await openShelf(page, 6)
  await expect(page.getByTestId('shelf-empty')).toBeVisible()
  await page.getByTestId('open-shelf').click()
  await page.getByRole('button', { name: 'Remove this shelf' }).click()
  await wholeSet(page)
  await expect(rows(page)).toHaveCount(5)
})

test('plans: tap to open, ⋯ for copy, rename and delete; new empty section and new from an AFI set', async ({ page }) => {
  await loadData(page)
  const plans = page.getByTestId('plan-list').locator('li')
  await page.getByTestId('open-plans').click()
  await expect(plans).toHaveCount(1)
  await expect(plans.first()).toContainText('Open now')
  await expect(plans.first().getByRole('button', { name: 'Copy' })).toHaveCount(0) // tucked away until asked for
  await plans.first().getByTestId('entry-more').click()
  await plans.first().getByRole('button', { name: 'Copy' }).click()
  await expect(page.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03) (copy)')
  // rename the copy
  await page.getByTestId('open-plans').click()
  await expect(plans).toHaveCount(2)
  const copy = plans.filter({ hasText: '(copy)' })
  await copy.getByTestId('entry-more').click()
  await copy.getByRole('button', { name: 'Rename' }).click()
  await page.getByLabel('Plan name').fill('Ketchup proposed')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(plans.filter({ hasText: 'Ketchup proposed' })).toContainText('Open now')
  // tap the other plan to open it
  await plans.filter({ hasText: 'AFI 2026-03' }).getByTestId('open-plan').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03)')
  // a new empty section
  await page.getByTestId('open-plans').click()
  await page.getByTestId('new-plan').click()
  await page.getByTestId('new-blank').click()
  await page.getByRole('button', { name: '3', exact: true }).click()
  await page.getByRole('button', { name: '36 in' }).click()
  await page.getByTestId('start-blank').click()
  await expect(page.getByTestId('plan-name')).toHaveText('New 3-shelf section')
  await expect(rows(page)).toHaveCount(3)
  // a new plan from an AFI set, found by name
  await page.getByTestId('open-plans').click()
  await page.getByTestId('tab-new').click()
  await page.getByTestId('reset-search').fill('pickles')
  await expect(page.locator('[data-testid^="afi-"]')).toHaveCount(1)
  await page.getByTestId('afi-demo-pickles').click()
  await expect(page.getByTestId('plan-name')).toHaveText('Pickles Relish (AFI 2026-02)')
  await expect(rows(page)).toHaveCount(2)
  // delete the proposed plan, after an "are you sure"
  await page.getByTestId('open-plans').click()
  await expect(plans).toHaveCount(4)
  const victim = plans.filter({ hasText: 'Ketchup proposed' })
  await victim.getByTestId('entry-more').click()
  await victim.getByRole('button', { name: 'Delete Ketchup proposed' }).click()
  await page.getByTestId('confirm-yes').click()
  await expect(plans).toHaveCount(3)
  await expect(plans.filter({ hasText: 'Ketchup proposed' })).toHaveCount(0)
})

test('aisles: a two-door freezer set opens as an aisle; make one from two plans; rename and delete it', async ({ page }) => {
  await loadData(page)
  await page.getByTestId('open-plans').click()
  await page.getByTestId('tab-new').click()
  await page.getByTestId('new-aisle').click()
  await expect(page.getByTestId('aisle-needs-two')).toBeVisible() // only one section so far
  await page.getByTestId('new-afi').click()
  await page.getByTestId('afi-demo-freezer').click()
  await expect(page.getByTestId('plan-name')).toHaveText('Frozen Pizza Dinners (AFI 2026-01)')
  await expect(page.locator('.appbar-sub')).toContainText('Aisle · 2 sections')
  await expect(page.locator('.board-label').first()).toContainText('A · Shelf 2')
  // make an aisle from two plans
  await page.getByTestId('open-plans').click()
  await expect(page.getByTestId('aisle-list').locator('li')).toHaveCount(1)
  await page.getByTestId('tab-new').click()
  await page.getByTestId('new-aisle').click()
  const pick = (t) => page.getByTestId('make-aisle').locator('.row').filter({ hasText: t }).click()
  await pick('door 2')
  await pick('Ketchup Mustard')
  await page.getByTestId('aisle-name').fill('Mixed aisle')
  await page.getByTestId('save-aisle').click()
  await expect(page.getByTestId('plan-name')).toHaveText('Mixed aisle')
  // rename it, then delete it: its sections stay as plans
  await page.getByTestId('open-plans').click()
  const aisles = page.getByTestId('aisle-list').locator('li')
  await expect(aisles).toHaveCount(2)
  const mixed = aisles.filter({ hasText: 'Mixed aisle' })
  await expect(mixed).toContainText('Open now')
  await mixed.getByTestId('entry-more').click()
  await mixed.getByRole('button', { name: 'Rename' }).click()
  await page.getByLabel('Aisle name').fill('Condiments')
  await page.getByRole('button', { name: 'Save' }).click()
  const renamed = aisles.filter({ hasText: 'Condiments' })
  await renamed.getByTestId('entry-more').click()
  await renamed.getByRole('button', { name: 'Delete aisle Condiments' }).click()
  await page.getByTestId('confirm-yes').click() // the Plans panel is still open behind the question
  await expect(aisles).toHaveCount(1)
  await expect(page.getByTestId('plan-list').locator('li')).toHaveCount(3) // the ketchup set and the two freezer doors
})

test('backup: export, then load it on a fresh phone; the import also takes a store-data file', async ({ page, browser }, info) => {
  await loadData(page)
  await openProduct(page, 0, 0)
  await openRow(page).getByRole('button', { name: 'One more facing' }).click()
  const facings = await openRow(page).getByTestId('row-facings').innerText()
  await page.getByTestId('open-plans').click()
  await expect(page.getByTestId('backup-due')).toBeVisible() // changed and never backed up
  await page.getByTestId('tab-backup').click()
  await expect(page.getByTestId('store-info')).toContainText(`${demo.items.length} made-up demo products`)
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-backup').click()])
  const file = info.outputPath('backup.json')
  await download.saveAs(file)
  await expect(page.getByTestId('backup-due')).toHaveCount(0)
  // a newer store-data file goes in through the same Import button; the message stays in the panel
  await page.getByTestId('import-file').setInputFiles(CATALOG)
  await expect(page.locator('.ok-msg')).toContainText(`Store data loaded: ${demo.items.length} products.`)
  // a fresh phone: the backup alone brings back the store data and the plan
  const ctx = await browser.newContext()
  const fresh = await ctx.newPage()
  await fresh.goto('./')
  await fresh.getByTestId('data-file').setInputFiles(file)
  await fresh.getByRole('button', { name: 'Got it' }).click() // the welcome, on a phone that has not seen it
  await expect(fresh.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03)')
  await rows(fresh).nth(0).getByTestId('tile').nth(0).click()
  await expect(fresh.locator('.frow.open').getByTestId('row-facings')).toHaveText(facings)
  await ctx.close()
})

test('tools: one list without repeats; guesses, print, compare with a copy, sales help all open', async ({ page }) => {
  await loadData(page)
  await page.getByTestId('open-tools').click()
  await expect(page.locator('.tool-title')).toHaveText(['Measure as you go', 'Print or save as PDF', 'Sales help', 'Compare with another plan', 'Shelf sizes', 'Default size guesses', 'How it works'])
  await expect(page.getByTestId('redo')).toBeDisabled() // nothing to redo yet
  await page.getByTestId('tool-guesses').click()
  await expect(page.getByRole('dialog', { name: 'Default size guesses' })).toBeVisible()
  await done(page)
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-shelf').click()
  await expect(page.getByRole('dialog', { name: /Shelf \d.* size/ })).toBeVisible()
  await done(page)
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-measure').click()
  await expect(page.getByTestId('mode-measure')).toHaveAttribute('aria-checked', 'true')
  await done(page)
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-sales').click()
  await expect(page.getByRole('dialog', { name: 'Sales help' })).toBeVisible()
  await done(page)
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-print').click()
  await page.getByTestId('make-pdf').click()
  await expect(page.getByTestId('print-ready')).toContainText('Ready', { timeout: 20_000 }) // making a PDF is slow on a busy computer
  await done(page)
  // compare: copy the plan, change the copy, see the change
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-compare').click()
  await page.getByTestId('compare-copy').click()
  await expect(page.getByTestId('plan-name')).toContainText('(copy)')
  await done(page)
  await openProduct(page, 0, 0)
  await openRow(page).getByRole('button', { name: 'One more facing' }).click()
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-compare').click()
  await expect(page.getByTestId('compare-result')).toContainText('1')
})

test('scan panel: typing the numbers finds a product in the plan and shows it on its shelf', async ({ page }) => {
  await loadData(page)
  const onShelf2 = demo.resets[0].shelves[1].items[3]
  await page.getByTestId('open-scan-bar').click()
  await page.getByTestId('scan-typed').fill(onShelf2.upc)
  await page.getByRole('button', { name: 'Look up' }).click()
  await expect(page.getByTestId('scan-hit')).toContainText(onShelf2.description, { ignoreCase: true })
  await expect(page.getByTestId('scan-where')).toContainText('Shelf 2')
  await page.getByTestId('scan-show').click()
  await expect(page.getByTestId('focus-name')).toHaveText('Shelf 2')
  await expect(openRow(page).locator('.row-name')).toHaveText(/Ketchup/)
})

test('drag a product to another shelf', async ({ page }, info) => {
  await loadData(page)
  const top = await shelfNames(page, 5)
  const four = await shelfNames(page, 4)
  const from = await center(rows(page).nth(0).getByTestId('tile').nth(2))
  const target = await rows(page).nth(1).locator('.shelf-canvas').boundingBox()
  await drag(page, info, from, { x: target.x + target.width - 10, y: target.y + target.height / 2 })
  await expect.poll(() => shelfNames(page, 4)).toHaveLength(four.length + 1)
  expect((await shelfNames(page, 4)).at(-1)).toBe(top[2])
  expect(await shelfNames(page, 5)).toHaveLength(top.length - 1)
})

test('phone: the whole set fits on the screen without scrolling', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'phone only')
  await loadData(page)
  await expect.poll(() => page.getByTestId('d-window').evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
  const hint = await page.getByTestId('whole-hint').boundingBox()
  const scan = await page.locator('.scan-bubble').boundingBox()
  const text = await page.getByTestId('whole-hint').evaluate((el) => { // where the words are, not the padding around them
    const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { bottom: b.bottom }
  })
  expect(hint.y).toBeGreaterThan(0)
  expect(text.bottom).toBeLessThanOrEqual(scan.y) // the hint is not hidden behind the Scan button
})

// ---------- a first-time user ----------

test('first screen: the demo opens with no file, the welcome shows once, and How it works is under Tools', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Shelf Planner' })).toBeVisible()
  await expect(page.getByTestId('storage-broken')).toHaveCount(0)
  await page.getByTestId('try-demo').click()
  const welcome = page.getByRole('dialog', { name: 'Welcome' })
  await expect(welcome.getByTestId('help-steps').locator('li')).toHaveCount(5)
  await expect(welcome.getByTestId('help-demo')).toContainText('made-up demo products')
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03)')
  await saved(page)
  await page.reload()
  await expect(page.getByTestId('status-pill')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0) // not shown a second time
  await page.getByTestId('open-tools').click()
  await page.getByTestId('tool-help').click()
  const help = page.getByRole('dialog', { name: 'How it works' })
  await expect(help.getByTestId('help-words')).toContainText('Facing')
  await expect(help).toContainText('press and hold')
  await done(page)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('first screen: a file that is not a Shelf Planner file is refused in plain words', async ({ page }, info) => {
  const junk = info.outputPath('holiday.json')
  fs.writeFileSync(junk, JSON.stringify({ photos: 'of the dog' }))
  const text = info.outputPath('notes.json')
  fs.writeFileSync(text, 'not json at all')
  await page.goto('./')
  await page.getByTestId('data-file').setInputFiles(junk)
  await expect(page.getByTestId('welcome-error')).toContainText('This is not a Shelf Planner file')
  await page.getByTestId('data-file').setInputFiles(text)
  await expect(page.getByTestId('welcome-error')).toContainText('Could not read that file')
  await expect(page.getByTestId('try-demo')).toBeEnabled() // still usable after a wrong file
})

test('a browser that cannot save says so on the first screen', async ({ page }) => {
  await page.addInitScript(() => {
    // what a locked-down browser does: opening the app's storage fails
    Object.defineProperty(window, 'indexedDB', { value: { open() { const req = {}; setTimeout(() => { req.error = new Error('storage is off'); req.onerror?.() }, 0); return req } } })
  })
  await page.goto('./')
  await expect(page.getByTestId('storage-broken')).toContainText('not letting Shelf Planner save')
})

test('keyboard: Tab to a shelf and press Enter to open it; Escape closes a panel and focus goes back', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'a keyboard is a desktop thing')
  await loadData(page)
  const shelf3 = rows(page).nth(2).getByTestId('board-label')
  await shelf3.focus()
  await expect(shelf3).toHaveAccessibleName(/Work on Shelf 3/)
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('focus-name')).toHaveText('Shelf 3')
  // a panel takes the focus when it opens and hands it back when it closes
  await page.getByTestId('open-tools').focus()
  await page.keyboard.press('Enter')
  const tools = page.getByRole('dialog', { name: 'Tools' })
  await expect(tools).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(tools).toHaveCount(0)
  await expect(page.getByTestId('open-tools')).toBeFocused()
})

test('an empty shelf offers Add and Scan right there', async ({ page }) => {
  await loadData(page)
  await page.getByTestId('open-plans').click()
  await page.getByTestId('new-plan').click()
  await page.getByTestId('new-blank').click()
  await page.getByTestId('start-blank').click()
  await rows(page).first().getByTestId('board-label').click()
  const empty = page.getByTestId('shelf-empty')
  await expect(empty).toContainText('Nothing on this shelf yet')
  await empty.getByRole('button', { name: 'Scan one' }).click()
  await expect(page.getByRole('dialog', { name: 'Scan a barcode' })).toBeVisible()
  await done(page)
  await empty.getByRole('button', { name: 'Add a product' }).click()
  await page.getByTestId('search-input').fill("sunnyvale's mayo, 15") // punctuation does not get in the way
  await page.getByTestId('add-result').first().click()
  await expect(page.getByTestId('shelf-rows').getByTestId('frow')).toHaveCount(1)
})

test('a scanned product that is not in the store list can be added and given a name', async ({ page }) => {
  await loadData(page)
  await openShelf(page, 1)
  await page.getByTestId('open-scan-bar').click()
  const unknown = `49000000001${checkDigit('49000000001')}` // made up; not in the demo list
  await page.getByTestId('scan-typed').fill(unknown)
  await page.getByRole('button', { name: 'Look up' }).click()
  await expect(page.getByTestId('scan-hit')).toContainText('Not in your store’s list')
  await page.getByTestId('scan-add').click()
  await expect(openRow(page).locator('.row-name')).toHaveText(/^UPC 4-90000-00001-\d$/i)
  await expect(openRow(page)).toContainText('not in store files')
  await openRow(page).getByTestId('details').click()
  await page.getByTestId('name-it').click()
  await page.getByLabel('Product name').fill('Local honey 12 oz')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByTestId('selected-panel')).toContainText('Local Honey 12 Oz')
  await done(page)
  await expect(openRow(page).locator('.row-name')).toHaveText('Local Honey 12 Oz')
  await saved(page)
  await page.reload()
  await expect(rows(page)).toHaveCount(5) // the app is open again
  expect((await shelfNames(page, 1)).at(-1)).toBe('Local honey 12 oz') // the name is saved with the plan
})

test('the tag never calls a problem good news: too tall is "to check", with the reason in the panel', async ({ page }) => {
  await loadData(page)
  await openShelf(page, 1)
  await page.getByTestId('open-shelf').click()
  await page.getByTestId('field-clearanceIn').fill('5')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  const n = (await shelfNames(page, 1)).length
  await expect(page.getByTestId('section-status')).toHaveText(`${n} to check`)
  await expect(page.getByTestId('status-pill')).toHaveClass(/caution/)
  await page.getByTestId('status-pill').click()
  await expect(page.getByTestId('summary-status')).toHaveText('Fits side to side')
  await expect(page.getByTestId('summary')).toContainText(`${n} products too tall for the room above`)
})

test('if a screen breaks: a plain message, the plans are safe, a backup can be saved, and the app opens again', async ({ page }) => {
  await loadData(page)
  await openProduct(page, 0, 0)
  await openRow(page).getByRole('button', { name: 'One more facing' }).click()
  const facings = await openRow(page).getByTestId('row-facings').innerText()
  // break the next start on purpose: sorting names (used when the product list is prepared) throws
  await page.addInitScript(() => { window.__breakOnce = sessionStorage.getItem('broke') !== '1'; if (window.__breakOnce) { sessionStorage.setItem('broke', '1'); Intl.Collator = function () { throw new Error('test: the screen broke') } } })
  await saved(page)
  await page.reload()
  const crash = page.getByTestId('crash')
  await expect(crash).toContainText('Something went wrong')
  await expect(crash).toContainText('Your plans are safe')
  await expect(crash).toContainText('test: the screen broke')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('crash-backup').click()])
  const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'))
  expect(backup.kind).toBe('shelf-planner-backup')
  expect(backup.plans).toHaveLength(1)
  expect(backup.plans[0].shelves.at(-1).items[0].facings).toBe(Number(facings))
  await page.getByTestId('crash-reload').click() // the second start is not broken
  await expect(page.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03)')
})

test('a damaged plan saved on the phone is repaired at start instead of breaking the app', async ({ page }) => {
  await loadData(page)
  // damage what is saved: one shelf becomes nonsense, two products lose their barcode, one of them its name too
  await saved(page)
  await page.evaluate(() => new Promise((resolve, reject) => {
    const req = indexedDB.open('shelf-planner')
    req.onsuccess = () => {
      const tx = req.result.transaction('kv', 'readwrite')
      const kv = tx.objectStore('kv')
      const get = kv.get('plans')
      get.onsuccess = () => {
        const plans = get.result
        const p = Object.values(plans)[0]
        p.shelves[0] = 'nonsense'
        delete p.shelves[1].items[0].upc // a name but no barcode: kept
        delete p.shelves[1].items[1].upc // no barcode and no name: nothing to know it by
        delete p.shelves[1].items[1].description
        kv.put(plans, 'plans')
      }
      tx.oncomplete = () => { req.result.close(); resolve() }
      tx.onerror = () => reject(tx.error)
    }
  }))
  const before = demo.resets[0].shelves[1].items.length
  await saved(page)
  await page.reload()
  await expect(page.locator('.toast')).toContainText('A damaged plan was repaired: Ketchup Mustard')
  await expect(rows(page)).toHaveCount(4) // the broken shelf is gone, the rest is there
  const names = await shelfNames(page, 1) // what was shelf 2 is now the bottom shelf
  expect(names).toHaveLength(before - 1) // only the one with nothing to know it by is gone
  expect(names[0]).toBe(demo.resets[0].shelves[1].items[0].description) // the one with a name but no barcode is still first
  await expect(page.getByTestId('crash')).toHaveCount(0)
})

test('an update that arrives while the app is open is announced, with a button to use it', async ({ page }) => {
  await loadData(page)
  await expect(page.getByTestId('update-ready')).toHaveCount(0)
  await page.evaluate(() => window.dispatchEvent(new Event('shelf-planner-updated'))) // what main.jsx sends when a new version takes over
  await expect(page.getByTestId('update-ready')).toContainText('A newer version of the app is ready')
  await page.getByTestId('update-ready').getByRole('button', { name: 'Use it now' }).click()
  await expect(page.getByTestId('status-pill')).toBeVisible() // reloaded
  await expect(page.getByTestId('update-ready')).toHaveCount(0)
})

// ---------- your own products without anyone's help: a product list saved as CSV ----------

const productCsv = (rows) => ['UPC,Description,Size,Case Pack,Category,Cost,Retail', ...rows].join('\n')
const csvRow = (first11, name, size, group) => `${first11}${checkDigit(first11)},${name},${size},12,${group},1.11,2.99`

test('first screen: a product list (CSV) starts an empty section; cost and retail columns are never kept', async ({ page }, info) => {
  const file = info.outputPath('my-products.csv')
  fs.writeFileSync(file, productCsv([csvRow('48000000001', 'Corner Store Salsa', '16 oz', 'Dips'), csvRow('48000000002', 'Corner Store Chips', '10 oz', 'Snacks'), 'no barcode here,Mystery,,,,,']))
  await page.goto('./')
  await page.getByTestId('data-file').setInputFiles(file)
  await page.getByRole('button', { name: 'Got it' }).click()
  await expect(page.getByTestId('plan-name')).toHaveText('My section')
  await expect(rows(page)).toHaveCount(5)
  await rows(page).last().getByTestId('board-label').click()
  await page.getByTestId('shelf-empty').getByRole('button', { name: 'Add a product' }).click()
  await page.getByTestId('search-input').fill('salsa')
  await expect(page.locator('.results li').first()).toContainText('Corner Store Salsa')
  await expect(page.locator('.results li').first()).toContainText('16 oz · pack 12 · Dips')
  await page.getByTestId('add-result').click()
  await expect(page.getByTestId('shelf-rows').getByTestId('frow')).toHaveCount(1)
  await page.getByTestId('open-plans').click()
  await page.getByTestId('tab-backup').click()
  await expect(page.getByTestId('store-info')).toContainText('Store data: 2 products')
  // nothing from the cost or retail columns reached the phone's storage
  const saved = await page.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('shelf-planner')
    req.onsuccess = () => { const g = req.result.transaction('kv').objectStore('kv').get('catalog'); g.onsuccess = () => resolve(JSON.stringify(g.result)) }
  }))
  expect(saved).toContain('CORNER STORE SALSA')
  expect(saved).not.toMatch(/1\.11|2\.99|cost|retail/i)
})

test('a product list replaces the demo straight away, but asks before replacing a real list', async ({ page }, info) => {
  const one = info.outputPath('list-one.csv')
  fs.writeFileSync(one, productCsv([csvRow('48000000001', 'Corner Store Salsa', '16 oz', 'Dips')]))
  const two = info.outputPath('list-two.csv')
  fs.writeFileSync(two, productCsv([csvRow('48000000001', 'Corner Store Salsa', '16 oz', 'Dips'), csvRow('48000000002', 'Corner Store Chips', '10 oz', 'Snacks')]))
  const notProducts = info.outputPath('notes.csv')
  fs.writeFileSync(notProducts, 'Day,Notes\nMonday,Reset the ketchup\n')
  await loadData(page)
  await page.getByTestId('open-plans').click()
  await page.getByTestId('tab-backup').click()
  await page.getByTestId('import-file').setInputFiles(notProducts)
  await expect(page.locator('.sheet .error')).toContainText('Could not find a column named UPC or Barcode')
  await page.getByTestId('import-file').setInputFiles(one)
  await expect(page.locator('.ok-msg')).toContainText('Store data loaded: 1 product. The demo plans are still under Your plans')
  await expect(page.getByTestId('store-info')).toContainText('Store data: 1 product,')
  // now there is a real list on the phone: the next one asks first, and Cancel changes nothing
  await page.getByTestId('import-file').setInputFiles(two)
  const ask = page.getByRole('dialog', { name: 'Use this product list?' })
  await expect(ask).toContainText('This file has 2 products')
  await expect(ask).toContainText('It replaces the 1 product on this phone. Your plans, photos and sizes stay.')
  await ask.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByTestId('store-info')).toContainText('Store data: 1 product,')
  await page.getByTestId('import-file').setInputFiles(two)
  await page.getByTestId('confirm-yes').click()
  await expect(page.locator('.toast')).toContainText('Store data loaded: 2 products.')
  await expect(page.getByTestId('plan-name')).toHaveText('Ketchup Mustard (AFI 2026-03)') // the plan is still there
})

test('a phone held sideways is asked to turn upright; upright, and on a computer, the note never shows', async ({ page }, info) => {
  await loadData(page)
  await expect(page.getByTestId('rotate-note')).toBeHidden()
  await page.setViewportSize({ width: 844, height: 390 })
  if (info.project.name === 'phone') await expect(page.getByTestId('rotate-note')).toBeVisible()
  else await expect(page.getByTestId('rotate-note')).toBeHidden() // a short window on a computer is left alone
  await page.setViewportSize(info.project.use.viewport)
  await expect(page.getByTestId('rotate-note')).toBeHidden()
})

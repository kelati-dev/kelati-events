/**
 * Clicks through the built site in a real browser with the clock frozen.
 * Run `npm run build` first. Add "live" to serve it the way kelati.media does:
 * the page at /events/, and its files at /_next and /events.json.
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
const handler = createRequire(import.meta.url)('serve-handler')

// Fixed test data, so editing real events never breaks a test.
const samples = JSON.parse(readFileSync(new URL('./sample-events.json', import.meta.url), 'utf8'))
const live = process.argv[2] === 'live'
const path = live ? '/events/' : '/'
const server = createServer((req, res) => {
  if (live) {
    const { pathname, search } = new URL(req.url, 'http://x')
    if (pathname === '/events/') req.url = '/' + search
    else if (!/^\/(_next\/|events\.json$|icon\.svg$)/.test(pathname)) { res.statusCode = 404; return res.end() }
  }
  return handler(req, res, { public: 'out', trailingSlash: true })
}).listen(0)
const url = `http://127.0.0.1:${server.address().port}${path}`
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
let passed = 0

async function open(time, query = '', options = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, ...options })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()))
  await page.clock.install({ time: new Date(time) })
  page.events = 'events' in options ? options.events : samples
  await page.route('https://res.cloudinary.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }))
  await page.route('https://subscribe-forms.beehiiv.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.route('**/events.json', (r) => (page.events ? r.fulfill({ json: page.events }) : r.fulfill({ status: 500 })))
  await page.goto(url + query)
  if (options.events !== null) await page.getByRole('navigation').waitFor()
  return page
}
const cards = (p) => p.locator('article:visible').count()
const heading = async (p) => (await p.locator('nav h2').innerText()).replace(/\s+/g, ' ')
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
const toggle = (p) => p.getByRole('switch', { name: 'Free only' }).click()
async function check(name, run) {
  await run()
  passed++
  console.log(`ok  ${name}`)
}

try {
  const TUE = '2026-12-22T19:00Z'
  await check('bare link opens this weekend, 5 events, All Weekend first', async () => {
    const p = await open(TUE)
    assert.match(await heading(p), /This weekend Dec 24 – 27, 2026/)
    assert.equal(await cards(p), 5)
    assert.deepEqual((await p.locator('.day h3').allInnerTexts()).map((t) => t.split('\n')[0].toLowerCase()),
      ['all weekend', 'thursday', 'friday', 'saturday', 'sunday'])
    assert.equal(await p.locator('article').getByText('Under the Bridge Market').count(), 1)
    assert.equal(await p.getByRole('link', { name: /Organizer page/ }).count(), 4)
    assert.equal(await p.locator('.labels').getByText('Sample').count(), 5)
    mkdirSync('dist', { recursive: true })
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: 'dist/phone.png', fullPage: true })
    await p.setViewportSize({ width: 1280, height: 900 })
    await p.screenshot({ path: 'dist/desktop.png', fullPage: true })
    assert.deepEqual(p.errors, [])
  })
  await check('Free only, next, reload and browser Back', async () => {
    const p = await open(TUE)
    await toggle(p)
    assert.equal(await cards(p), 3)
    assert.equal(await p.locator('.paid').count(), 0)
    assert(p.url().endsWith('/?free=1'))
    await click(p, 'Next weekend')
    assert.match(await heading(p), /Next weekend Dec 31 – Jan 3, 2027/)
    assert.equal(await cards(p), 2)
    assert(p.url().endsWith('/?weekend=2026-12-31&free=1'))
    await p.reload()
    await p.getByRole('navigation').waitFor()
    assert.equal(await cards(p), 2)
    await toggle(p)
    assert.equal(await cards(p), 3)
    await p.goBack()
    await p.waitForFunction(() => document.querySelectorAll('article').length === 2)
    await click(p, 'Previous weekend')
    assert(p.url().endsWith('/?free=1'), 'returning to this weekend drops the date from the link')
    assert.deepEqual(p.errors, [])
  })
  await check('a weekend with nothing listed shows the empty state', async () => {
    const p = await open(TUE, '?weekend=2027-01-07')
    assert.match(await heading(p), /Upcoming weekend/)
    await p.getByText('Nothing listed yet').waitFor()
    await p.screenshot({ path: 'dist/empty.png' })
  })
  await check('past weekends are labeled, with a way back', async () => {
    const p = await open(TUE)
    await click(p, 'Previous weekend')
    assert.match(await heading(p), /Past weekend Dec 17 – 20/)
    await p.getByText('This weekend has passed').waitFor()
    await p.screenshot({ path: 'dist/past.png' })
    await click(p, 'Back to this weekend')
    assert.equal(await cards(p), 5)
  })
  await check('Saturday: finished events move under Already ended', async () => {
    const p = await open('2026-12-26T22:00Z') // Sat 2 PM
    assert.equal(await cards(p), 2)
    await p.getByText('Already ended (3)').click()
    assert.equal(await cards(p), 5)
    await p.screenshot({ path: 'dist/saturday.png', fullPage: true })
  })
  await check('Sunday night: wrap message links to next weekend', async () => {
    const p = await open('2026-12-28T06:00Z') // Sun 10 PM
    await p.getByText('That’s a wrap on this weekend').waitFor()
    await click(p, 'See Dec 31 – Jan 3')
    assert.equal(await cards(p), 3)
  })
  await check('an open tab moves to the new weekend at midnight Monday', async () => {
    const p = await open('2026-12-28T07:59Z')
    assert.match(await heading(p), /Dec 24 – 27/)
    await p.clock.runFor(90_000)
    assert.match(await heading(p), /This weekend Dec 31 – Jan 3/)
  })
  await check('a visitor in Tokyo still gets the Seattle weekend', async () => {
    const p = await open('2026-12-28T02:00Z', '', { timezoneId: 'Asia/Tokyo' }) // Sun 6 PM Seattle
    assert.match(await heading(p), /Dec 24 – 27/)
  })
  await check('sample events still fill the demo in March', async () => {
    const p = await open('2027-03-09T20:00Z')
    assert.match(await heading(p), /This weekend Mar 11 – 14/)
    assert.equal(await cards(p), 5)
  })
  await check('no sideways scrolling at 320px', async () => {
    const p = await open(TUE, '', { viewport: { width: 320, height: 700 } })
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  })
  const event = { name: 'First', startDate: '2026-12-26', startTime: '12:00', venue: 'V', highlight: 'H', free: true }
  await check('changing events.json updates an open page without a rebuild', async () => {
    const p = await open(TUE, '', { events: [event] })
    assert.equal(await cards(p), 1)
    p.events = [event, { ...event, name: 'Added later' }]
    await p.clock.runFor(61_000)
    await p.locator('article').getByText('Added later').waitFor()
    p.events = [{ ...event, startTime: 'noon' }] // a bad edit keeps the last good list
    await p.clock.runFor(61_000)
    assert.equal(await cards(p), 2)
  })
  await check('past weekends with real events show them as ended', async () => {
    const p = await open(TUE, '?weekend=2026-12-17', { events: [{ ...event, startDate: '2026-12-18' }] })
    assert.match(await heading(p), /Past weekend/)
    assert.equal(await p.getByText('Ended', { exact: true }).count(), 1)
  })
  await check('if the file will not load, there is a retry', async () => {
    const p = await open(TUE, '', { events: null })
    await p.getByText('The events didn’t load').waitFor()
    p.events = [event]
    await click(p, 'Try again')
    await p.locator('article').getByText('First').waitFor()
  })
  await check('phone: Calendar switch, then an event jumps to its card', async () => {
    const p = await open(TUE)
    assert.equal(await p.locator('.month').isVisible(), false)
    await click(p, 'calendar')
    assert.equal(await p.locator('.list').isVisible(), false)
    assert.equal(await p.locator('.cell').count(), 20)
    await p.getByRole('button', { name: /^Dumplings on the Dock, Sunday/ }).click()
    await p.waitForFunction(() => document.activeElement.id.endsWith('dumplings-on-the-dock'))
    assert.equal(await p.locator('.month').isVisible(), false)
    assert.deepEqual(p.errors, [])
  })
  await check('desktop: list and calendar together, top picks first, 3 a day at most', async () => {
    const day = (name, extra) => ({ ...event, name, ...extra })
    const p = await open(TUE, '', { viewport: { width: 1280, height: 800 }, events: [
      day('A'), day('B'), day('C'), day('Star', { topPick: true, startTime: '20:00' }),
      day('Later', { startDate: '2027-01-09' }), day('Long', { startDate: '2026-12-01', endDate: '2027-01-05' })] })
    assert(await p.locator('.list').isVisible() && await p.locator('.month').isVisible())
    const cell = p.locator('.cell').filter({ hasText: 'Star' })
    assert.deepEqual((await cell.locator('button > span:first-child').allInnerTexts()).slice(0, 3), ['Star', 'A', 'B'])
    assert.equal(await cell.getByRole('button', { name: /^1 more/ }).count(), 1)
    assert.equal(await p.locator('.season button').count(), 1)
    await click(p, 'Next month')
    await p.getByRole('button', { name: /^Later/ }).click()
    assert.match(await heading(p), /Jan 7 – 10/)
  })
  await check('light mode switches, is remembered, and the email button is right', async () => {
    const p = await open(TUE)
    const theme = () => p.evaluate(() => document.documentElement.dataset.theme)
    assert.equal(await theme(), 'dark')
    await click(p, 'Switch to light mode')
    assert.equal(await theme(), 'light')
    assert.equal(await p.evaluate(() => localStorage.getItem('kelati-theme')), 'light')
    await p.reload()
    await p.getByRole('navigation').waitFor()
    assert.equal(await theme(), 'light')
    await click(p, 'Switch to dark mode')
    assert.equal(await theme(), 'dark')
    assert.equal(await p.getByRole('link', { name: /^Email/ }).getAttribute('href'), 'mailto:kelati.media@gmail.com')
    assert.deepEqual(p.errors.filter((e) => !/Failed to load resource/.test(e)), [])
  })
  await check('the Beehiiv form is added once, after the events', async () => {
    const p = await open(TUE)
    assert.equal(await p.locator('.signup script[data-beehiiv-form]').count(), 1)
    assert(await p.evaluate(() => !!(document.querySelector('.signup').compareDocumentPosition([...document.querySelectorAll('article')].at(-1)) & 2)))
  })
  console.log(`\n${passed} browser checks passed at ${path}`)
} finally {
  await browser.close()
  server.close()
}

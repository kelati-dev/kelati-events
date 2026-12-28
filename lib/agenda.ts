/**
 * All calendar rules live here, with no React, so they can be tested directly.
 *
 * Dates are plain "YYYY-MM-DD" strings that mean a day in Seattle. A weekend is
 * identified by its Thursday. Weeks run Monday to Sunday, so Monday through
 * Wednesday already point at the weekend ahead.
 */
export type EventEntry = {
  name: string
  startDate: string
  endDate?: string
  startTime: string
  endTime?: string
  venue: string
  highlight: string
  free: boolean
  /** Shown as written: "$18", "$30+" (from $30), "≤$55" (up to $55), or $ to $$$$ if the exact price is unknown. */
  price?: string
  link?: string
  sample?: boolean
  /** A couple of words for the calendar. Falls back to the full name. */
  short?: string
  /** Shown first, in red, on the calendar. */
  topPick?: boolean
  /** A paid partnership. Labeled "Sponsored" and shown in the brand red, with Kelati's affiliate link in `link`. */
  sponsored?: boolean
}

export type Now = { date: string; time: string }
export type WeekendStatus = 'past' | 'current' | 'next' | 'future'
export type Group = { id: string; title: string; date?: string; events: EventEntry[] }

const DAY = 86_400_000
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`)
export const addDays = (date: string, n: number) =>
  new Date(toMs(date) + n * DAY).toISOString().slice(0, 10)
const daysBetween = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY)

export function isDate(value: unknown): value is string {
  return typeof value === 'string' && DATE.test(value) &&
    !Number.isNaN(toMs(value)) && addDays(value, 0) === value
}

/** The date and time in Seattle right now, wherever the visitor is. */
export function seattleNow(at = new Date()): Now {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles', hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(at)
  const p = Object.fromEntries(parts.map(({ type, value }) => [type, value]))
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` }
}

/** The Thursday of the Monday-to-Sunday week that contains this date. */
export function weekendOf(date: string) {
  const daysSinceMonday = (new Date(toMs(date)).getUTCDay() + 6) % 7
  return addDays(date, 3 - daysSinceMonday)
}

export function weekendStatus(thursday: string, today: string): WeekendStatus {
  const diff = daysBetween(weekendOf(today), thursday)
  return diff < 0 ? 'past' : diff === 0 ? 'current' : diff === 7 ? 'next' : 'future'
}

export const isMultiDay = (e: EventEntry) => !!e.endDate && e.endDate > e.startDate

/** Without an endTime, an event counts as on until its day is over. */
export function hasEnded(e: EventEntry, now: Now) {
  let date = e.endDate ?? e.startDate
  if (!e.endTime) return now.date > date
  if (e.endTime <= e.startTime) date = addDays(date, 1) // runs past midnight
  return `${now.date} ${now.time}` >= `${date} ${e.endTime}`
}

const inWeekend = (e: EventEntry, thursday: string) =>
  e.startDate <= addDays(thursday, 3) && (e.endDate ?? e.startDate) >= thursday

const byStart = (a: EventEntry, b: EventEntry) =>
  `${a.startDate} ${a.startTime} ${a.name}`.localeCompare(`${b.startDate} ${b.startTime} ${b.name}`)

export const eventsFor = (events: EventEntry[], thursday: string, freeOnly: boolean) =>
  events.filter((e) => inWeekend(e, thursday) && (!freeOnly || e.free)).sort(byStart)

/** Thursday to Sunday, then All Weekend. Empty groups are left out. */
export function groupEvents(events: EventEntry[], thursday: string): Group[] {
  const days = ['Thursday', 'Friday', 'Saturday', 'Sunday'].map((title, i) => {
    const date = addDays(thursday, i)
    return { id: title.toLowerCase(), title, date, events: events.filter((e) => !isMultiDay(e) && e.startDate === date) }
  })
  return [...days, { id: 'all-weekend', title: 'All Weekend', events: events.filter(isMultiDay) }]
    .filter((g) => g.events.length > 0)
}

/** Runs longer than a long weekend would fill every square, so they get their own strip. */
export const isSeasonLong = (e: EventEntry) => !!e.endDate && daysBetween(e.startDate, e.endDate) > 3
export const lastDay = (e: EventEntry) => e.endDate ?? e.startDate
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}
/** Thursday to Sunday of every weekend that touches the month. */
export function monthDays(month: string) {
  const days: string[] = []
  for (let t = weekendOf(`${month}-01`); t.slice(0, 7) <= month; t = addDays(t, 7)) {
    if (addDays(t, 3).slice(0, 7) >= month) days.push(...[0, 1, 2, 3].map((n) => addDays(t, n)))
  }
  return days
}
/** Season-long events that are over. The daily update takes these out; past weekends keep the rest. */
export const endedSeasons = (events: EventEntry[], today: string) => events.filter((e) => isSeasonLong(e) && lastDay(e) < today)

const rank = (e: EventEntry) => (e.topPick ? 0 : e.sponsored ? 1 : 2)
/** Top picks first, then sponsored, then by start time. */
export const eventsOn = (events: EventEntry[], date: string) =>
  events.filter((e) => !isSeasonLong(e) && e.startDate <= date && lastDay(e) >= date)
    .sort((a, b) => rank(a) - rank(b) || a.startTime.localeCompare(b.startTime))

/** First later weekend with something on, for the empty state's shortcut. */
export function nextWeekendWithEvents(events: EventEntry[], after: string, freeOnly: boolean) {
  const last = events.reduce((max, e) => ((e.endDate ?? e.startDate) > max ? (e.endDate ?? e.startDate) : max), after)
  for (let t = addDays(after, 7); t <= last; t = addDays(t, 7)) {
    if (eventsFor(events, t, freeOnly).length) return t
  }
  return null
}

/**
 * DEMO ONLY. Moves `"sample": true` events forward by whole weeks once their
 * dates pass, so the prototype never opens empty. Real events never move.
 */
export function rollSamples(events: EventEntry[], today: string): EventEntry[] {
  const samples = events.filter((e) => e.sample)
  if (!samples.length) return events
  const first = weekendOf(samples.map((e) => e.startDate).sort()[0])
  const shift = daysBetween(first, weekendOf(today))
  if (shift <= 0) return events
  return events.map((e) => !e.sample ? e : {
    ...e,
    startDate: addDays(e.startDate, shift),
    ...(e.endDate && { endDate: addDays(e.endDate, shift) }),
  })
}

/* ---------- URL ---------- */

/** No parameters means "the current weekend", which is what makes the link evergreen. */
export function readUrl(search: string): { weekend: string | null; freeOnly: boolean } {
  const q = new URLSearchParams(search)
  const weekend = q.get('weekend')
  return { weekend: isDate(weekend) ? weekendOf(weekend) : null, freeOnly: q.get('free') === '1' }
}

export function writeUrl(weekend: string | null, freeOnly: boolean) {
  const q = new URLSearchParams()
  if (weekend) q.set('weekend', weekend)
  if (freeOnly) q.set('free', '1')
  return q.size ? `?${q}` : ''
}

/* ---------- Formatting ---------- */

const fmt = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(toMs(date)))

export const monthLabel = (month: string) => fmt(`${month}-01`, { month: 'long', year: 'numeric' })
export const longDate = (date: string) => fmt(date, { weekday: 'long', month: 'long', day: 'numeric' })
export const shortDate = (date: string) => fmt(date, { month: 'short', day: 'numeric' })
const dayDate = (date: string) => fmt(date, { weekday: 'short', month: 'short', day: 'numeric' })

export function weekendLabel(thursday: string) {
  const sunday = addDays(thursday, 3)
  const sameMonth = thursday.slice(0, 7) === sunday.slice(0, 7)
  return `${shortDate(thursday)} – ${sameMonth ? Number(sunday.slice(8)) : shortDate(sunday)}`
}

function clock(time: string) {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`
}

export const startLabel = (e: EventEntry) => clock(e.startTime).replace(' ', '\u00a0')

export function whenLabel(e: EventEntry) {
  const range = e.endTime ? `${clock(e.startTime)} – ${clock(e.endTime)}` : clock(e.startTime)
  const hours = range.replaceAll(' ', '\u00a0') // keeps "10 AM – 4 PM" on one line
  return isMultiDay(e) ? `${dayDate(e.startDate)} – ${dayDate(e.endDate!)}\n${hours} daily` : hours
}

/** A dollar amount like "$18", "$30+" or "≤$55", or $ to $$$$ when only the rough price is known. */
const PRICE = /^(\${1,4}|≤?\$\d[\d,]*(\.\d\d)?\+?)$/

/** Rounds to the nearest dollar for the card: "$43.61+" becomes "$44+". */
export const roundPrice = (price: string) =>
  price.replace(/\d[\d,]*\.\d+/, (n) => Math.round(Number(n.replaceAll(',', ''))).toLocaleString('en-US'))

/* ---------- Checking events.json ---------- */

/** Returns plain-English problems. Any problem stops the build, so a typo can't go live. */
export function findProblems(data: unknown): string[] {
  if (!Array.isArray(data)) return ['events.json must be a list that starts with [ and ends with ].']
  const known = ['name', 'startDate', 'endDate', 'startTime', 'endTime', 'venue', 'highlight', 'free', 'price', 'link', 'sample', 'short', 'topPick', 'sponsored']
  return data.flatMap((e, i) => {
    if (!e || typeof e !== 'object') return [`Event ${i + 1}: must be wrapped in { }.`]
    const out: string[] = []
    const say = (msg: string) => out.push(`Event ${i + 1}${e.name ? ` ("${e.name}")` : ''}: ${msg}`)
    for (const key of ['name', 'venue', 'highlight']) {
      if (typeof e[key] !== 'string' || !e[key].trim()) say(`"${key}" is missing.`)
    }
    if (!isDate(e.startDate)) say('"startDate" must be a real date like "2027-01-08".')
    if (e.endDate !== undefined && !isDate(e.endDate)) say('"endDate" must be a real date like "2027-01-10".')
    if (typeof e.startTime !== 'string' || !TIME.test(e.startTime)) say('"startTime" must be 24-hour time like "18:00".')
    if (e.endTime !== undefined && (typeof e.endTime !== 'string' || !TIME.test(e.endTime))) say('"endTime" must be 24-hour time like "21:00".')
    if (typeof e.free !== 'boolean') say('"free" must be true or false, without quotes.')
    if (e.free === false && !e.price && !e.sponsored) say('is paid but has no "price". Add one like "$18", or "$" to "$$$$" if you only know roughly.')
    if (e.free === true && e.price) say('is marked free but also has a "price".')
    if (e.price !== undefined && (typeof e.price !== 'string' || !PRICE.test(e.price))) say('"price" must be in quotes, like "$18", "$30+" or "≤$55". Use "$" to "$$$$" if the exact price is unknown.')
    if (e.link !== undefined && !/^https?:\/\/\S+$/.test(String(e.link))) say('"link" must start with https://. Remove the line if there is no link.')
    if (e.sample !== undefined && typeof e.sample !== 'boolean') say('"sample" must be true or false, without quotes.')
    if (e.sponsored !== undefined && typeof e.sponsored !== 'boolean') say('"sponsored" must be true or false, without quotes.')
    for (const key of Object.keys(e)) if (!known.includes(key)) say(`"${key}" is not a field this calendar knows. Check the spelling.`)
    if (isDate(e.startDate)) {
      const end = isDate(e.endDate) ? e.endDate : e.startDate
      if (end < e.startDate) say('"endDate" is before "startDate".')
      else if (end < weekendOf(e.startDate)) say('is only on Monday to Wednesday, so it would never show. This calendar lists Thursday to Sunday.')
    }
    return out
  })
}

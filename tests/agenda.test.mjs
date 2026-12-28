import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  endedSeasons, eventsFor, eventsOn, findProblems, groupEvents, hasEnded, monthDays, readUrl, rollSamples, roundPrice, seattleNow,
  weekendLabel, weekendOf, weekendStatus, whenLabel, writeUrl,
} from '../lib/agenda.ts'

const base = { name: 'A', startDate: '2027-01-08', startTime: '18:00', venue: 'V', highlight: 'H', free: true }
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const samples = read('./sample-events.json') // fixed test data, so editing real events never breaks a test

test('every day of a week points at that week\'s Thursday', () => {
  for (let d = 21; d <= 27; d++) assert.equal(weekendOf(`2026-12-${d}`), '2026-12-24')
  assert.equal(weekendOf('2026-12-28'), '2026-12-31')
})

test('the weekend follows Seattle time, including daylight saving', () => {
  // Sunday 11:59 PM, then midnight Monday, in Seattle (UTC-8)
  assert.equal(weekendOf(seattleNow(new Date('2026-12-28T07:59Z')).date), '2026-12-24')
  assert.equal(weekendOf(seattleNow(new Date('2026-12-28T08:00Z')).date), '2026-12-31')
  // Same edge in summer (UTC-7)
  assert.equal(weekendOf(seattleNow(new Date('2027-07-12T06:59Z')).date), '2027-07-08')
  assert.equal(weekendOf(seattleNow(new Date('2027-07-12T07:00Z')).date), '2027-07-15')
  assert.deepEqual(seattleNow(new Date('2027-03-14T10:00Z')), { date: '2027-03-14', time: '03:00' })
})

test('weekend status', () => {
  const s = (t) => weekendStatus(t, '2026-12-22')
  assert.deepEqual(['2026-12-17', '2026-12-24', '2026-12-31', '2027-01-07'].map(s), ['past', 'current', 'next', 'future'])
})

test('multi-day events appear once, under All Weekend', () => {
  const groups = groupEvents(eventsFor(samples, '2026-12-24', false), '2026-12-24')
  assert.deepEqual(groups.map((g) => [g.title, g.events.length]),
    [['Thursday', 1], ['Friday', 1], ['Saturday', 1], ['Sunday', 1], ['All Weekend', 1]])
})

test('a run of several weeks shows in each of its weekends', () => {
  const run = [{ ...base, startDate: '2026-12-01', endDate: '2027-01-10' }]
  for (const t of ['2026-12-03', '2026-12-24', '2027-01-07']) assert.equal(eventsFor(run, t, false).length, 1)
  assert.equal(eventsFor(run, '2027-01-14', false).length, 0)
})

test('8 samples, 5 and 3, with free-only counts of 3 and 2', () => {
  assert.equal(samples.length, 8)
  assert(samples.every((e) => e.sample))
  assert.deepEqual(['2026-12-24', '2026-12-31'].map((t) => [eventsFor(samples, t, false).length, eventsFor(samples, t, true).length]), [[5, 3], [3, 2]])
})

test('events end at endTime, after midnight if needed, or at the end of the day', () => {
  const at = (date, time) => ({ date, time })
  assert.equal(hasEnded({ ...base, endTime: '21:00' }, at('2027-01-08', '20:59')), false)
  assert.equal(hasEnded({ ...base, endTime: '21:00' }, at('2027-01-08', '21:00')), true)
  assert.equal(hasEnded({ ...base, endTime: '01:00' }, at('2027-01-09', '00:59')), false)
  assert.equal(hasEnded({ ...base, endTime: '01:00' }, at('2027-01-09', '01:00')), true)
  assert.equal(hasEnded(base, at('2027-01-08', '23:59')), false)
  assert.equal(hasEnded(base, at('2027-01-09', '00:00')), true)
})

test('samples roll forward by whole weeks; real events never move', () => {
  const rolled = rollSamples([...samples, base], '2027-02-10')
  assert.equal(rolled[0].startDate, '2027-02-11')
  assert.equal(rolled[1].endDate, '2027-02-14')
  assert.equal(rolled.at(-1).startDate, base.startDate)
  assert.equal(rollSamples(samples, '2026-12-22'), samples)
})

test('the URL round-trips, and bad input falls back to this weekend', () => {
  assert.equal(writeUrl(null, false), '')
  assert.equal(writeUrl(null, true), '?free=1')
  assert.deepEqual(readUrl(writeUrl('2026-12-31', true)), { weekend: '2026-12-31', freeOnly: true })
  assert.equal(readUrl('?weekend=2026-12-26').weekend, '2026-12-24')
  for (const bad of ['nope', '2026-02-31', '2026-13-01']) assert.equal(readUrl(`?weekend=${bad}`).weekend, null)
})

test('labels', () => {
  assert.equal(weekendLabel('2026-12-24'), 'Dec 24 – 27')
  assert.equal(weekendLabel('2026-12-31'), 'Dec 31 – Jan 3')
  assert.equal(whenLabel({ ...base, startTime: '00:30', endTime: '12:00' }), '12:30\u00a0AM\u00a0–\u00a012\u00a0PM')
})

test('the real events.json has no mistakes', () => {
  assert.deepEqual(findProblems(read('../public/events.json')), [])
})

test('mistakes in events.json are explained', () => {
  assert.deepEqual(findProblems(samples), [])
  const problem = (change) => findProblems([{ ...base, ...change }]).join(' ')
  assert.match(problem({ startDate: '2027-02-30' }), /real date/)
  assert.match(problem({ startTime: '6pm' }), /24-hour/)
  assert.match(problem({ free: 'yes' }), /true or false/)
  assert.match(problem({ link: 'javascript:alert(1)' }), /https/)
  assert.match(problem({ endDate: '2027-01-01' }), /before/)
  assert.match(problem({ startDate: '2027-01-05' }), /Monday to Wednesday/)
  assert.match(problem({ start_time: '18:00' }), /spelling/)
})

test('the calendar shows Thursday to Sunday for every weekend touching the month', () => {
  const dec = monthDays('2026-12')
  assert.deepEqual([dec.length, dec[0], dec.at(-1)], [20, '2026-12-03', '2027-01-03'])
  const nov = monthDays('2026-11') // Nov 1 is a Sunday, Nov 30 a Monday
  assert.deepEqual([nov.length, nov[0], nov.at(-1)], [20, '2026-10-29', '2026-11-29'])
})

test('sponsored events come after top picks and before the rest', () => {
  const day = [{ ...base, name: 'plain', startTime: '09:00' }, { ...base, name: 'ad', sponsored: true }, { ...base, name: 'top', topPick: true }]
  assert.deepEqual(eventsOn(day, base.startDate).map((e) => e.name), ['top', 'ad', 'plain'])
  assert.match(findProblems([{ ...base, sponsored: 'yes' }]).join(), /sponsored/)
})

test('only season-long events that are over get removed', () => {
  const list = [
    { ...base, name: 'over', endDate: '2027-01-15' }, { ...base, name: 'last day', endDate: '2027-01-16' },
    { ...base, name: 'old weekend', endDate: '2027-01-10' }, { ...base, name: 'old day' },
  ]
  assert.deepEqual(endedSeasons(list, '2027-01-16').map((e) => e.name), ['over'])
})

test('a price is an amount, or dollar signs when the amount is unknown', () => {
  const problems = (price) => findProblems([{ ...base, free: false, price }]).length
  for (const price of ['$10', '$39.80', '$30+', '≤$55', '$1,200', '$', '$$$$']) assert.equal(problems(price), 0, price)
  for (const price of ['cheap', 'From $30', '18', '$$$$$', 18]) assert.equal(problems(price), 1, String(price))
})

test('prices round to the nearest dollar', () => {
  const rounded = { '$39.80': '$40', '$43.61+': '$44+', '$37.42+': '$37+', '≤$55': '≤$55', '$1,199.50': '$1,200', $$$: '$$$' }
  for (const [price, label] of Object.entries(rounded)) assert.equal(roundPrice(price), label)
})

test('every paid event needs a price, unless it is sponsored', () => {
  assert.equal(findProblems([{ ...base, free: false }]).length, 1)
  assert.equal(findProblems([{ ...base, free: false, sponsored: true }]).length, 0)
})

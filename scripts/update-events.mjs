/**
 * Updates public/events.json in one go. New events come in as a JSON list:
 *
 *   npm run update-events <<'EVENTS'
 *   [ { "name": "…", … } ]
 *   EVENTS
 *
 * It adds the ones that aren't there yet and removes season-long events that have ended.
 * Every other event stays, including past ones. If anything is wrong, the file isn't touched.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { endedSeasons, findProblems, seattleNow } from '../lib/agenda.ts'

const file = new URL('../public/events.json', import.meta.url)
const stop = (message) => { console.error(`Nothing was changed. ${message}`); process.exit(1) }

const input = process.stdin.isTTY ? '' : readFileSync(0, 'utf8').trim()
let incoming = []
try { if (input) incoming = JSON.parse(input) } catch (error) { stop(`The new events aren't valid JSON: ${error.message}`) }
const problems = findProblems(incoming)
if (problems.length) stop(`The new events need a fix:\n- ${problems.join('\n- ')}`)

const events = JSON.parse(readFileSync(file, 'utf8'))
const id = (e) => `${e.name.trim().toLowerCase()}|${e.startDate}`
const have = new Set(events.map(id))
const added = incoming.filter((e) => !have.has(id(e)) && have.add(id(e)))
const ended = endedSeasons(events, seattleNow().date)

added.forEach((e) => console.log(`+ ${e.name} (${e.startDate})`))
ended.forEach((e) => console.log(`- ${e.name} (ended ${e.endDate})`))
if (!added.length && !ended.length) console.log('Already up to date.')
else writeFileSync(file, `${JSON.stringify([...added, ...events.filter((e) => !ended.includes(e))], null, 2)}\n`)

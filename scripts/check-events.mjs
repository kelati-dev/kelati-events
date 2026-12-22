/** Runs before every build. A mistake in events.json stops the build with a readable message. */
import { readFileSync } from 'node:fs'
import { findProblems } from '../lib/agenda.ts'

let data
try {
  data = JSON.parse(readFileSync(new URL('../public/events.json', import.meta.url), 'utf8'))
} catch (error) {
  console.error(`events.json isn't valid JSON (usually a missing or extra comma):\n${error.message}`)
  process.exit(1)
}
const problems = findProblems(data)
if (problems.length) {
  console.error(`events.json needs a fix:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(`events.json looks good: ${data.length} events.`)

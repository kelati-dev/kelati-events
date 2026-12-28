'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  roundPrice, addDays, eventsFor, groupEvents, hasEnded, isMultiDay, nextWeekendWithEvents, readUrl, rollSamples,
  seattleNow, shortDate, weekendLabel, weekendOf, weekendStatus, whenLabel, writeUrl,
  type EventEntry, type Group, type Now,
} from '../lib/agenda.ts'
import { useEvents } from '../lib/useEvents.ts'
import NewsletterSignup from './NewsletterSignup.tsx'
import SiteHeader from './SiteHeader.tsx'
import MonthCalendar from './MonthCalendar.tsx'

const STATUS = {
  past: 'Past weekend', current: 'This weekend', next: 'Next weekend', future: 'Upcoming weekend',
}

export default function EventsAgenda({ eventsUrl, logo }: { eventsUrl: string; logo?: string }) {
  const { events: source, failed, retry } = useEvents(eventsUrl)
  // The page is built ahead of time, so "now" is only known in the browser.
  const [now, setNow] = useState<Now | null>(null)
  // null = follow the current weekend. A date = the visitor picked one.
  const [picked, setPicked] = useState<string | null>(null)
  const [freeOnly, setFreeOnly] = useState(false)
  // Phones show one side at a time, like List / Map on Kelati Eats.
  const [view, setView] = useState<'list' | 'calendar'>('list')
  // The card to jump to after a calendar click.
  const [target, setTarget] = useState<{ id: string } | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.location.hash === '#calendar') setView('calendar')
  }, [])
  useEffect(() => {
    if (!target) return
    const card = document.getElementById(target.id)
    if (!card) return
    card.closest('details')?.setAttribute('open', '')
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    card.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
    card.focus({ preventScroll: true })
    card.classList.add('found')
    const timer = setTimeout(() => card.classList.remove('found'), 2500)
    return () => { clearTimeout(timer); card.classList.remove('found') }
  }, [target])

  useEffect(() => {
    const tick = () => setNow((old) => {
      const next = seattleNow()
      return old?.date === next.date && old.time === next.time ? old : next
    })
    const fromUrl = () => {
      const url = readUrl(window.location.search)
      setPicked(url.weekend)
      setFreeOnly(url.freeOnly)
    }
    fromUrl()
    tick()
    // A tab left open since last week catches up by itself.
    const timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('popstate', fromUrl)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('popstate', fromUrl)
    }
  }, [])

  const today = now?.date
  const events = useMemo(() => (source && today ? rollSamples(source, today) : null), [source, today])

  function show(weekend: string, free: boolean) {
    const next = weekend === weekendOf(seattleNow().date) ? null : weekend
    setPicked(next)
    setFreeOnly(free)
    try {
      window.history.pushState(null, '', window.location.pathname + writeUrl(next, free))
    } catch { /* Some embedded previews block URL changes. The controls still work. */ }
  }

  const thursday = now ? picked ?? weekendOf(now.date) : ''
  function openEvent(e: EventEntry, date: string) {
    show(weekendOf(date), freeOnly)
    setView('list')
    setTarget({ id: cardId(e) })
  }
  function openWeekend(date: string) {
    show(weekendOf(date), freeOnly)
    setView('list')
    listRef.current?.scrollTo({ top: 0 })
  }

  return (
    <main className="events" data-view={view}>
      <div className="panel" ref={listRef}>
        <SiteHeader view={view} setView={setView} logo={logo} />
        <div className="list">
          <p className="intro">This page only lists weekend events in Seattle, Thursday through Sunday. Sign up below to get the list in your inbox.</p>
          {now && events
            ? <Agenda {...{ events, now, freeOnly, show, thursday }} />
            : failed
              ? <div className="loading" role="alert">
                  <p>The events didn’t load.</p>
                  <button type="button" className="link" onClick={retry}>Try again</button>
                </div>
              : <p className="loading">Loading events…</p>}
          <NewsletterSignup />
          <footer>All times are Seattle time.</footer>
        </div>
      </div>
      <div className="stage">
        {now && events && <MonthCalendar {...{ events, now, thursday, freeOnly, openEvent, openWeekend }} />}
      </div>
    </main>
  )
}

const cardId = (e: EventEntry) => `event-${e.startDate}-${e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

function Agenda({ events, now, thursday, freeOnly, show }: {
  events: EventEntry[]; now: Now; thursday: string; freeOnly: boolean
  show: (weekend: string, freeOnly: boolean) => void
}) {
  const current = weekendOf(now.date)
  const status = weekendStatus(thursday, now.date)
  const isPast = status === 'past'
  const all = eventsFor(events, thursday, false)
  const shown = freeOnly ? all.filter((e) => e.free) : all
  // Past weekends show everything. This weekend moves finished events to the bottom.
  const ended = isPast ? [] : shown.filter((e) => hasEnded(e, now))
  const groups = groupEvents(shown.filter((e) => !ended.includes(e)), thursday)
  const later = nextWeekendWithEvents(events, thursday > current ? thursday : current, freeOnly)

  return (
    <>
      <nav className={isPast ? 'weekend past' : 'weekend'} aria-label="Choose a weekend">
        <button type="button" aria-label="Previous weekend" onClick={() => show(addDays(thursday, -7), freeOnly)}>←</button>
        <h2 aria-live="polite">
          <small>{STATUS[status]}</small>
          {weekendLabel(thursday)}<span className="year">, {addDays(thursday, 3).slice(0, 4)}</span>
        </h2>
        <button type="button" aria-label="Next weekend" onClick={() => show(addDays(thursday, 7), freeOnly)}>→</button>
      </nav>

      <div className="tools">
        <button type="button" role="switch" aria-checked={freeOnly} className="toggle" onClick={() => show(thursday, !freeOnly)}>
          <i aria-hidden="true" />Free only
        </button>
        {status !== 'current' && (
          <button type="button" className="link" onClick={() => show(current, freeOnly)}>Back to this weekend</button>
        )}
      </div>

      {isPast && <p className="notice">This weekend has passed.</p>}

      {groups.map((group) => <Section key={group.id} group={group} thursday={thursday} past={isPast} />)}

      {!groups.length && (
        <section className="empty">
          <h3>{ended.length ? 'That’s a wrap on this weekend'
            : freeOnly && all.length ? 'No free events this weekend'
            : isPast ? 'No events saved for this weekend' : 'Nothing listed yet'}</h3>
          <p>{ended.length ? 'Everything listed has finished.'
            : freeOnly && all.length ? `There ${all.length === 1 ? 'is 1 paid event' : `are ${all.length} paid events`} if you turn the filter off.`
            : isPast ? 'Head back to see what’s coming up.' : 'New events are added every week, so check back soon.'}</p>
          <div>
            {freeOnly && all.length > 0 && !ended.length &&
              <button type="button" onClick={() => show(thursday, false)}>Show all events</button>}
            {isPast ? <button type="button" onClick={() => show(current, freeOnly)}>See this weekend</button>
              : later && <button type="button" onClick={() => show(later, freeOnly)}>See {weekendLabel(later)}</button>}
          </div>
        </section>
      )}

      {ended.length > 0 && (
        <details className="ended">
          <summary>Already ended ({ended.length})</summary>
          {ended.map((e) => <Card key={e.name + e.startDate} event={e} past showDay />)}
        </details>
      )}
    </>
  )
}

function Section({ group, thursday, past }: { group: Group; thursday: string; past: boolean }) {
  return (
    <section className="day" aria-labelledby={group.id}>
      <h3 id={group.id}>{group.title}<small>{group.date ? shortDate(group.date) : weekendLabel(thursday)}</small></h3>
      {group.events.map((e) => <Card key={e.name + e.startDate} event={e} past={past} />)}
    </section>
  )
}

/** The price read aloud, since "≤" and "$$$" don't read well. */
const priceWords = (price: string) => /^\$+$/.test(price)
  ? `Price level ${price.length} of 4`
  : `Price: ${price.replace('≤', 'up to ').replace('+', ' and up')}`

function Card({ event: e, past, showDay }: { event: EventEntry; past: boolean; showDay?: boolean }) {
  // Sponsored events link to Kelati's own affiliate link, not the organizer's page.
  const linkText = e.sponsored ? 'Get tickets' : 'Organizer page'
  return (
    <article id={cardId(e)} tabIndex={-1} className={`card${past ? ' over' : ''}${e.sponsored ? ' sponsored' : ''}`}>
      <div className="labels">
        {e.sponsored && <b className="ad">Sponsored</b>}
        {!e.sponsored && e.free && <b className="free">Free</b>}
        {!e.sponsored && !e.free && e.price && <b className="paid" role="img" aria-label={priceWords(roundPrice(e.price))}>{roundPrice(e.price)}</b>}
        {e.sample && <b className="sample">Sample</b>}
        {past && <b className="sample">Ended</b>}
      </div>
      <h4>{e.name}</h4>
      <p className="when">{showDay && !isMultiDay(e) && `${shortDate(e.startDate)}, `}{whenLabel(e)}</p>
      <p className="venue">{e.venue}</p>
      <p className="highlight">{e.highlight}</p>
      {e.link && (
        <a href={e.link} target="_blank" rel={`noopener noreferrer${e.sponsored ? ' sponsored' : ''}`} aria-label={`${linkText} for ${e.name} (opens in a new tab)`}>
          {linkText} ↗
        </a>
      )}
    </article>
  )
}

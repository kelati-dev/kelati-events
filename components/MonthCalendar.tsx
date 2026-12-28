import { useEffect, useState } from 'react'
import {
  addMonths, eventsOn, hasEnded, isSeasonLong, lastDay, longDate, monthDays, monthLabel, shortDate, startLabel, weekendOf,
  type EventEntry, type Now,
} from '../lib/agenda.ts'

const MAX = 3 // events shown per day

export default function MonthCalendar({ events, now, thursday, freeOnly, openEvent, openWeekend }: {
  events: EventEntry[]; now: Now; thursday: string; freeOnly: boolean
  openEvent: (e: EventEntry, date: string) => void
  openWeekend: (date: string) => void
}) {
  const [month, setMonth] = useState(thursday.slice(0, 7))
  // Stepping through weekends in the list turns the calendar page too.
  useEffect(() => setMonth(thursday.slice(0, 7)), [thursday])

  const listed = freeOnly ? events.filter((e) => e.free) : events
  const days = monthDays(month)
  const season = listed.filter((e) => isSeasonLong(e) && e.startDate <= days[days.length - 1] && lastDay(e) >= days[0])

  return (
    <section className="month" aria-label="Month calendar">
      <div className="month-bar">
        <h2 aria-live="polite">{monthLabel(month)}</h2>
        <button type="button" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}>←</button>
        <button type="button" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}>→</button>
      </div>
      <div className="grid head" aria-hidden="true">
        {['Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="grid days" style={{ gridTemplateRows: `repeat(${days.length / 4}, minmax(var(--row), auto))` }}>
        {days.map((date) => {
          const on = eventsOn(listed, date)
          const cls = ['cell', date.slice(0, 7) !== month && 'other', date < now.date && 'gone',
            date === now.date && 'today', date >= thursday && weekendOf(date) === thursday && 'picked'].filter(Boolean).join(' ')
          return (
            <div key={date} className={cls}>
              <time dateTime={date} aria-label={longDate(date) + (date === now.date ? ', today' : '')}>{Number(date.slice(8))}</time>
              {on.slice(0, MAX).map((e) => (
                <button key={e.name} type="button" title={e.name} aria-label={`${e.name}, ${longDate(date)}${e.sponsored ? ', sponsored' : ''}`}
                  className={[e.sponsored ? 'sponsored' : e.topPick && 'top', hasEnded(e, now) && 'ended-chip'].filter(Boolean).join(' ')}
                  onClick={() => openEvent(e, date)}><span>{e.short ?? e.name}</span><small>{startLabel(e)}</small></button>
              ))}
              {on.length > MAX && <button type="button" className="more" aria-label={`${on.length - MAX} more on ${longDate(date)}`}
                onClick={() => openWeekend(date)}>+{on.length - MAX}<span> more</span></button>}
            </div>
          )
        })}
      </div>
      {season.length > 0 && (
        <div className="season">
          <h3>All season</h3>
          {season.map((e) => {
            const weekend = weekendOf(now.date)
            const date = lastDay(e) < now.date ? lastDay(e) : e.startDate > now.date ? e.startDate
              : lastDay(e) >= weekend ? weekend : lastDay(e)
            return <button key={e.name} type="button" className={e.sponsored ? 'sponsored' : undefined} onClick={() => openEvent(e, date)}>
              {e.name} <small>{lastDay(e) < now.date ? 'ended' : 'to'} {shortDate(lastDay(e))}</small></button>
          })}
        </div>
      )}
      <p className="key"><i aria-hidden="true" />Top pick{days.some((d) => eventsOn(listed, d).some((e) => e.sponsored)) || season.some((e) => e.sponsored) ? <><i className="ad" aria-hidden="true" />Sponsored</> : null}</p>
    </section>
  )
}

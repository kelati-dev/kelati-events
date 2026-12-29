import { useEffect, useState } from 'react'

const LOGO = 'https://res.cloudinary.com/dopurlvhm/image/upload/f_auto,q_auto,w_240/v1779899253/new_logo_3_biuado.png'
const EMAIL = 'kelati.media@gmail.com'
// Same key kelati.media uses, so a visitor's choice carries over between pages.
const THEME_KEY = 'kelati-theme'

const SOCIALS = [
  { name: 'TikTok', href: 'https://www.tiktok.com/@kelati.media', d: 'M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z' },
  { name: 'YouTube', href: 'https://www.youtube.com/@kelati_media', d: 'M21.6 7.2a2.5 2.5 0 0 0-1.77-1.77C18.27 5 12 5 12 5s-6.27 0-7.83.43A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.77 1.77C5.73 19 12 19 12 19s6.27 0 7.83-.43a2.5 2.5 0 0 0 1.77-1.77A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8ZM10 15V9l5.2 3Z' },
  { name: 'Instagram', href: 'https://www.instagram.com/kelati.media', d: 'M12 7.2a4.8 4.8 0 1 1 0 9.6 4.8 4.8 0 0 1 0-9.6Zm0 1.8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.1-3.3a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2ZM8 2.5h8A5.5 5.5 0 0 1 21.5 8v8a5.5 5.5 0 0 1-5.5 5.5H8A5.5 5.5 0 0 1 2.5 16V8A5.5 5.5 0 0 1 8 2.5Zm0 1.8A3.7 3.7 0 0 0 4.3 8v8A3.7 3.7 0 0 0 8 19.7h8a3.7 3.7 0 0 0 3.7-3.7V8A3.7 3.7 0 0 0 16 4.3Z' },
]
const MOON = 'M20.7 14.6A8.5 8.5 0 0 1 9.4 3.3 8.5 8.5 0 1 0 20.7 14.6Z'
const SUN = 'M12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9ZM11 1.5h2v3h-2zM11 19.5h2v3h-2zM1.5 11h3v2h-3zM19.5 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z'
const MAIL = 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm0 2v.4l8 5.1 8-5.1V7H4Zm16 2.8-7.46 4.75a1 1 0 0 1-1.08 0L4 9.8V17h16V9.8Z'

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={d} /></svg>

function useTheme() {
  const [light, setLight] = useState(false)
  function apply(next: boolean) {
    setLight(next)
    document.documentElement.dataset.theme = next ? 'light' : 'dark'
  }
  useEffect(() => {
    try { apply(localStorage.getItem(THEME_KEY) === 'light') } catch { /* storage is blocked: stay dark */ }
    const sync = (e: StorageEvent) => { if (e.key === THEME_KEY) apply(e.newValue === 'light') }
    window.addEventListener('storage', sync) // keeps other open tabs in step
    return () => window.removeEventListener('storage', sync)
  }, [])
  return {
    light,
    toggle() {
      apply(!light)
      try { localStorage.setItem(THEME_KEY, light ? 'dark' : 'light') } catch { /* still switches for this visit */ }
    },
  }
}

/** Same markup and class names as the header in kelati-dev/media-kit. If that one changes, change this and site-header.css. */
export default function SiteHeader({ view, setView, logo = LOGO }: {
  view: string; setView: (v: 'list' | 'calendar') => void; logo?: string
}) {
  const { light, toggle } = useTheme()
  return (
    <header className="site">
      <div className="brand">
        <div className="brand-row">
          <h1>Kelati <span>Events</span></h1>
          <div className="brand-actions">
            <button type="button" className="icon-btn" aria-label={`Switch to ${light ? 'dark' : 'light'} mode`} title="Switch theme" onClick={toggle}>
              <Icon d={light ? MOON : SUN} />
            </button>
            <a className="icon-btn" href={`mailto:${EMAIL}`} aria-label={`Email ${EMAIL}`} title={EMAIL}><Icon d={MAIL} /></a>
          </div>
        </div>
      </div>
      <div className="modes">
        <a className="mode" href="https://www.kelati.media/">Home</a>
        <a className="mode" href="https://www.kelati.media/events/" aria-current="page">Events</a>
        <a className="mode" href="https://www.kelati.media/eats/">Eats</a>
        <a className="mode" href="https://www.kelati.media/work/">Work</a>
        <div className="view-switch" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
          <button type="button" aria-pressed={view === 'calendar'} onClick={() => setView('calendar')}>Month</button>
        </div>
      </div>
      <div className="brand-sub">
        <div className="reach-wrap"><div className="reach">
          <div className="logo"><img src={logo} alt="Kelati logo: a shrugging figure in a red sweater and sunglasses" /></div>
          <div className="total"><strong>13K+</strong>
            <div className="total-side">
              <span className="reach-label">Total reach<br className="lb" /><b className="dot"> · </b>all platforms</span>
              <div className="head-socials">{SOCIALS.map((s) => (
                <a key={s.name} className="icon-btn" href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} title={s.name}><Icon d={s.d} /></a>
              ))}</div>
            </div>
          </div>
        </div></div>
      </div>
    </header>
  )
}

import { useEffect, useRef } from 'react'

const FORM_ID = '38dd2038-c9f5-42dd-b878-93c3798b4f35'
const BEEHIIV = 'https://subscribe-forms.beehiiv.com'

/** The Beehiiv form from kelati.media. Beehiiv draws the form and stores the signups; nothing is kept here. */
export default function NewsletterSignup() {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!box.current || box.current.childElementCount) return // add it once, even in React's dev double run
    const form = document.createElement('script')
    form.async = true
    form.src = `${BEEHIIV}/v3/loader.js`
    form.setAttribute('data-beehiiv-form', FORM_ID)
    box.current.append(form)
    const attribution = document.createElement('script')
    attribution.async = true
    attribution.src = `${BEEHIIV}/attribution.js`
    document.body.append(attribution)
  }, [])

  return <section className="signup" aria-label="Newsletter signup"><div ref={box} /></section>
}

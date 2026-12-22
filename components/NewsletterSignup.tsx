/**
 * PLACEHOLDER. Nothing typed here is collected or sent.
 * When this moves to kelati.media/events, replace the <div className="mock">
 * and the note with the Beehiiv form that is on that page today.
 */
export default function NewsletterSignup() {
  return (
    <section className="signup" aria-labelledby="signup">
      <h3 id="signup">Get the list by email</h3>
      <p>Things to do in Seattle, sent to your inbox.</p>
      <div className="mock">
        <input type="email" aria-label="Email address" placeholder="you@email.com" disabled />
        <button type="button" disabled>Sign up</button>
      </div>
      <p className="note">Preview only. This form isn’t connected yet.</p>
    </section>
  )
}

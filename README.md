# Kelati Events

One evergreen link that always opens to this weekend's Seattle events. Next.js App Router and React, exported as static files. No database, API keys or login. The newsletter form is Beehiiv's.

This is the page at **kelati.media/events**. It deploys to its own Vercel project, and the live site passes `/events` through to it.

## Run it

You need Node 22.18 or newer. In this folder:

```bash
npm install
npm run dev
```

Open http://localhost:3000. To check the real production build instead:

```bash
npm run build
npm run preview
```

Open http://localhost:4173. The preview reads `public/events.json` directly, so event edits show up on refresh. Run `npm run build` again only after design or code changes.

## How it behaves

- The bare link shows the current Thursday to Sunday in Seattle time. It switches to the next weekend at midnight on Monday.
- `?free=1` always opens to this weekend's free events, so it works well as a video link.
- `?weekend=2026-12-31` pins one weekend. Any date in that week works.
- Finished events move under "Already ended". Past weekends turn gray and are labeled.
- The calendar shows Thursday to Sunday, up to 3 events a day. Clicking one jumps to its card. On phones, a List / Month switch shows one side at a time, like Kelati Eats.
- Events longer than 4 days sit in the calendar's "All season" row.
- An event with an `endDate` appears once per weekend, under All Weekend at the bottom of the list.

## Where the events come from

Nothing is built into the page. It loads `public/events.json` when it opens, again every minute, and when someone returns to the tab. While `npm run dev` is running, save the file and the open page updates by itself within a minute, or right away if you refresh.

Light or dark mode is saved under the same name kelati.media uses, so a visitor's choice carries over.

## Add an event

Everything is in `public/events.json`. On GitHub:

1. Open `public/events.json` and click the pencil icon.
2. Copy an event from `{` to `}`, paste it, and change the details. Put a comma between events, with none after the last one.
3. Click **Commit changes**.

```json
{
  "name": "Event name",
  "startDate": "2027-01-08",
  "endDate": "2027-01-10",
  "startTime": "18:00",
  "endTime": "21:00",
  "venue": "Venue, Neighborhood",
  "highlight": "One short sentence on why to go.",
  "free": false,
  "price": "$15",
  "short": "Two words",
  "topPick": true,
  "link": "https://organizer-site.com"
}
```

| Field | Notes |
| --- | --- |
| `name`, `venue`, `highlight`, `startDate`, `startTime`, `free` | Required |
| `endDate` | Multi-day events only |
| `endTime` | Optional. Without it, the event stays listed until the day is over |
| `price` | Every paid event, rounded to the nearest dollar on the card: `"$18"`, `"$30+"` (from $30) or `"≤$55"` (up to $55). If you only know roughly, use `"$"` (up to $50), `"$$"` (up to $100), `"$$$"` (up to $200) or `"$$$$"` (over $200). Required, except for sponsored events |
| `link` | Leave the line out if there isn't one |
| `short` | Optional. A couple of words for the calendar, like "SantaCon". Without it, the full name shows |
| `topPick` | Optional. `true` puts the event first on its day, in red |
| `sponsored` | Optional. `true` for paid partnerships: a red card that says Sponsored instead of Free or a price. Put your own affiliate link in `link`; the card shows it as “Get tickets” |
| `sample` | Demo events only. Leave it out for real ones |

To add several at once and clear out season-long events that have ended, paste a list into `npm run update-events` (see the top of `scripts/update-events.mjs`).

Times are 24-hour Seattle time. Event order in the file doesn't matter, and old events can stay as your archive.

**What happens after you commit.** Each commit to `main` starts a new deployment. When it finishes, the page shows the new events, even in tabs that are already open. If the file has a mistake, the build fails with a message naming the event and field, and the last working version stays up. Run `npm run check` to check the file on your computer.

**Sample events.** An event with `"sample": true` gets a Sample label, and its dates move forward by whole weeks once they pass. Real events never move. You can remove `rollSamples` from `lib/agenda.ts` and `components/EventsAgenda.tsx`, along with its test.

## How it reaches kelati.media/events

`vercel.json` in the `media-kit` repo has four rewrites that fetch from `https://kelati-events.vercel.app`:

| On kelati.media | Why |
| --- | --- |
| `/events/` | The page |
| `/events.json` | The events |
| `/_next/...` | The page's scripts, styles and fonts |
| `/icon.svg` | The tab icon |

So the demo link and the live page always show the same thing, and you only deploy this project.

- **Keep this Vercel project public.** If you turn on Deployment Protection for its main address, kelati.media/events will show a login.
- **Don't rename the Vercel project** without updating those four lines.
- **To take the calendar off the live site**, point the `/events/` rewrite back to `/index.html`, remove the other three, and put `data-route="events"` back on the Events link in `public/index.html`.

To try a change first, commit it to a branch. Vercel gives each branch its own preview link.

## Tests

```bash
npm test                         # date rules and the events.json checker
npx playwright install chromium  # first time only
npm run build && npm run test:browser          # as the demo link serves it
node tests/browser.mjs live                     # as kelati.media serves it
```

## Later phase (not built)

- **Saved events and preferences.** Optional. Start with saving on the visitor's own device, which needs no account.
- **Sign-in.** Only if people want saves on every device. Use an established provider such as Clerk, Auth0 or Supabase Auth. Never store or handle passwords in this code.
- **Audience data.** Collect it only after clear consent, say what it's for, keep it minimal, and let people delete it.
- **Newsletter.** Build each issue from the same `public/events.json`, so an event is entered once. Keep opt-in and unsubscribe on.

## Where things are

| File | What it does |
| --- | --- |
| `public/events.json` | The events. The only file you edit each week |
| `components/EventsAgenda.tsx` | The React page |
| `components/SiteHeader.tsx` | The header, light/dark switch and links |
| `components/MonthCalendar.tsx` | The calendar |
| `components/NewsletterSignup.tsx` | The Beehiiv form |
| `lib/useEvents.ts` | Loads the events file |
| `lib/agenda.ts` | Weekend, filter and checking rules |
| `app/events.css` | Styling |
| `app/site-header.css` | Header styling, copied from the media-kit repo |

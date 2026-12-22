# Seattle Weekend: prototype for kelati.media/events

One evergreen link that always opens to this weekend's Seattle events. Next.js App Router and React, exported as static files. No database, API keys, login or analytics. The newsletter form at the bottom is an inactive placeholder.

This project is separate from the live site.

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
- The calendar shows Thursday to Sunday, up to 3 events a day. Clicking one jumps to its card. On phones, a List / Calendar switch shows one side at a time, like Kelati Eats.
- Events longer than 4 days sit in the calendar's "All season" row.
- An event with an `endDate` appears once per weekend, under All Weekend.

## Where the events come from

Nothing is built into the page. It loads `public/events.json` when it opens, again every minute, and when someone returns to the tab. While `npm run dev` is running, save the file and the open page updates by itself within a minute, or right away if you refresh.

Light or dark mode is saved under the same name kelati.media uses, so a visitor's choice carries over once this is on that site.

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
| `price` | Paid events only. Optional |
| `link` | Leave the line out if there isn't one |
| `short` | Optional. A couple of words for the calendar, like "SantaCon". Without it, the full name shows |
| `topPick` | Optional. `true` puts the event first on its day, in red |
| `sample` | Demo events only. Leave it out for real ones |

Times are 24-hour Seattle time. Event order in the file doesn't matter, and old events can stay as your archive.

**What happens after you commit.** Once the repo is connected to Vercel, each commit starts a new deployment. When it finishes, the page shows the new events, even in tabs that are already open. If the file has a mistake, the build fails with a message naming the event and field, and the last working version stays up. Run `npm run check` to check the file on your computer.

**Sample events.** An event with `"sample": true` gets a Sample label, and its dates move forward by whole weeks once they pass. Real events never move. Before launch, you can remove `rollSamples` from `lib/agenda.ts` and `components/EventsAgenda.tsx`, along with its test.

## Get a Vercel preview link

This makes a new Vercel project. It doesn't touch kelati.media, its DNS or its repo.

A new project's first deployment is always a production one, at its own `.vercel.app` address. It can be public until step 4, so check you're happy with the events in the file first.

1. On GitHub, create a new **private** repository named `kelati-events` with no README. In this folder run:

   ```bash
   git init -b main
   git add .
   git commit -m "Events prototype"
   git remote add origin https://github.com/YOUR-USERNAME/kelati-events.git
   git push -u origin main
   ```

2. In Vercel, choose **Add New > Project** and import `kelati-events`. Check the repo name: do not pick `media-kit`.
3. Leave the detected Next.js settings alone, add no domain, and click **Deploy**.
4. In that project, open **Settings > Deployment Protection**. Turn on **Vercel Authentication**, choose **All Deployments**, and save. If your plan only offers Standard Protection, use that. It protects the preview link in step 6 but not the project's main address.
5. On GitHub, open `public/events.json`, make a small edit, and choose **Create a new branch** when you commit. Name it `demo`.
6. In Vercel, open **Deployments** and wait for the `demo` deployment to say Ready. Open it and copy the address with `git-demo` in it. That link always shows the latest `demo` commit.
7. Open the link in a private window. It should ask for a Vercel login. For the call, share your own signed-in tab.

For later edits, switch to the `demo` branch on GitHub before you click the pencil.

## Move it to kelati.media/events later

`/events` currently holds your newsletter signup. The new page replaces it, with the signup at the bottom. `components/SiteHeader.tsx` is a copy of the header on your live site, including the 13K+ number, so swap in the real one. Then open `components/NewsletterSignup.tsx` and swap the placeholder for your current Beehiiv form. Then remove the old `/events` page, because two pages can't share one address. Try all of this on a preview branch of the live site before merging.

**Option A: copy the built files.** Tested by serving the build under `/events`.

```bash
BASE_PATH=/events npm run build
```

Copy everything inside `out/` into an `events` folder in the live site's static files folder (usually `public/events/`). After that, edit events in the live site's repo at `public/events/events.json`. You don't need to rebuild this project for event edits, only for design changes. The file isn't checked for mistakes there, so run `npm run check` here first if you're unsure.

**Option B: keep two projects and forward the address.** Better if you want mistakes caught before they go live, because this project checks the file on every deploy. Not tested yet.

1. In the events project on Vercel, add the environment variable `BASE_PATH` = `/events`, redeploy, and confirm the page works at `its-address.vercel.app/events/`.
2. Make that project's production address public, or visitors will hit a login.
3. In the live site's `vercel.json`, add:

   ```json
   {
     "rewrites": [
       { "source": "/events", "destination": "https://ITS-ADDRESS.vercel.app/events/" },
       { "source": "/events/:path*", "destination": "https://ITS-ADDRESS.vercel.app/events/:path*" }
     ]
   }
   ```

Before launch, also remove the `robots` line in `app/layout.tsx`, or search engines will skip the page.

## Tests

```bash
npm test                         # date rules and the events.json checker
npx playwright install chromium  # first time only
npm run build && npm run test:browser
```

## Later phase (not built)

- **Saved events and preferences.** Optional. Start with saving on the visitor's own device, which needs no account.
- **Sign-in.** Only if people want saves on every device. Use an established provider such as Clerk, Auth0 or Supabase Auth. Never store or handle passwords in this code.
- **Audience data.** Collect it only after clear consent, say what it's for, keep it minimal, and let people delete it.
- **Newsletter.** Connect the form to Beehiiv, then build each issue from the same `public/events.json`, so an event is entered once. Keep opt-in and unsubscribe on.

## Where things are

| File | What it does |
| --- | --- |
| `public/events.json` | The events. The only file you edit each week |
| `components/EventsAgenda.tsx` | The React page |
| `components/SiteHeader.tsx` | The header, light/dark switch and links |
| `components/MonthCalendar.tsx` | The calendar |
| `components/NewsletterSignup.tsx` | The newsletter placeholder |
| `lib/useEvents.ts` | Loads the events file |
| `lib/agenda.ts` | Weekend, filter and checking rules |
| `app/events.css` | Styling |

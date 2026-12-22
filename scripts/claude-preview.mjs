/** Bundles the same React page for the private Claude preview, with events.json beside it. */
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'

const { outputFiles } = await build({
  stdin: {
    contents: `import { createRoot } from 'react-dom/client'
import EventsAgenda from './components/EventsAgenda.tsx'
import './app/events.css'
createRoot(document.getElementById('root')).render(<EventsAgenda eventsUrl="events.json" />)`,
    resolveDir: process.cwd(), loader: 'tsx',
  },
  bundle: true, minify: true, write: false, outdir: 'dist', jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.woff2': 'dataurl', '.woff': 'empty' },
})
const pick = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Seattle weekend events prototype</title>
<meta name="claude:search" content="A mobile-first weekend agenda of Seattle events, Thursday through Sunday, on a dark page with a red skyline. Visitors step between weekends and switch on a Free only filter. Listings load from an events file, with a newsletter form at the bottom. Also called an events calendar.">
<style>${pick('.css')}</style>
</head>
<body>
<div id="root"></div>
<script>${pick('.js').replaceAll('</script', '<\\/script')}</script>
</body>
</html>`
mkdirSync('dist/claude-preview', { recursive: true })
writeFileSync('dist/claude-preview/index.html', html)
copyFileSync('public/events.json', 'dist/claude-preview/events.json')
console.log(`dist/claude-preview/index.html (${Math.round(html.length / 1024)} KB)`)

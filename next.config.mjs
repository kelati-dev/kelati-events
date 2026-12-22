/** Static export: `npm run build` writes plain HTML/CSS/JS to out/. */
export default {
  output: 'export',
  trailingSlash: true,
  agentRules: false,
  // Leave empty for a standalone preview. Set BASE_PATH=/events when the
  // built files will be served from kelati.media/events.
  basePath: process.env.BASE_PATH || '',
}

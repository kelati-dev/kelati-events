import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './events.css'

export const metadata: Metadata = {
  title: 'Seattle events this weekend | Kelati',
  description: 'A weekend agenda of things to do in Seattle, Thursday through Sunday.',
  robots: { index: false, follow: false }, // Prototype only. Remove when this goes live with real events.
}
export const viewport: Viewport = { themeColor: '#0d0d0d' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Applies a saved light/dark choice before the page shows, so it doesn't flash. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('kelati-theme')==='light')document.documentElement.dataset.theme='light'}catch{}" }} />
      </head>
      <body>{children}</body>
    </html>
  )
}

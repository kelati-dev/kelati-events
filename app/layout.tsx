import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import './events.css'

const TITLE = 'Things to do in Seattle this weekend | Kelati'
const DESCRIPTION = 'Concerts, festivals, art walks and free events in Seattle, Thursday through Sunday. Updated for this weekend by Kelati.'
const PAGE = 'https://www.kelati.media/events/'
const SHARE_IMAGE = 'https://res.cloudinary.com/dopurlvhm/image/upload/c_fill,w_1200,h_630,g_face,f_auto,q_auto/profile_yw2x2r'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // Search engines should list kelati.media, not the vercel.app address.
  alternates: { canonical: PAGE },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PAGE, type: 'website', images: [SHARE_IMAGE] },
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

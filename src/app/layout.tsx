import type { Metadata } from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/google-sans-flex';
import '@fontsource/space-mono/400.css';
import '@fontsource/press-start-2p/400.css';
import './globals.css';
import SiteChrome from '@/components/ui/SiteChrome';
import { SITE } from '@/content/site';


export const metadata: Metadata = {
  title: { default: `${SITE.name}: ${SITE.role}`, template: `%s · ${SITE.name}` },
  description: SITE.tagline,
  icons: { icon: '/favicon.svg?v=2' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ background: "#f3f1ec" }}>
      <body suppressHydrationWarning>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}

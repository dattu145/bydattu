import type { Metadata } from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/google-sans-flex';
import '@fontsource/space-mono/400.css';
import '@fontsource/press-start-2p/400.css';
import './globals.css';
import { Nav, Footer, SmoothScroll, Backdrop } from '@/components/ui/Shell';
import { SITE } from '@/content/site';
import PageLoader from '@/components/ui/PageLoader';


export const metadata: Metadata = {
  title: { default: `${SITE.name}: ${SITE.role}`, template: `%s · ${SITE.name}` },
  description: SITE.tagline,
  icons: { icon: '/favicon.svg?v=2' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ background: "#f3f1ec" }}>
      <body>
        <PageLoader />
        <Backdrop />
        <SmoothScroll>
          <Nav />
          <main>{children}</main>
          <Footer />
        </SmoothScroll>
      </body>
    </html>
  );
}

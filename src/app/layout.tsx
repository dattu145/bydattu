import type { Metadata } from 'next';
import '@fontsource-variable/space-grotesk';
import '@fontsource/space-mono/400.css';
import './globals.css';
import { Nav, Footer, SmoothScroll, Backdrop } from '@/components/ui/Shell';
import { SITE } from '@/content/site';


export const metadata: Metadata = {
  title: { default: `${SITE.name}: ${SITE.person}`, template: `%s · ${SITE.name}` },
  description: SITE.tagline,
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={{ background: "#07070a" }}>
      <body>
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

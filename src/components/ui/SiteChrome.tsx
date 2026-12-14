'use client';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Nav, Footer, SmoothScroll, Backdrop } from '@/components/ui/Shell';
import PageLoader from '@/components/ui/PageLoader';

/** Marketing chrome (loader, 3D backdrop, nav, footer). The studio and client portal render bare. */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const path = usePathname() || '';
  if (path.startsWith('/studio') || path.startsWith('/p/') || path.startsWith('/b/')) return <main>{children}</main>;
  return (<>
    <PageLoader />
    <Backdrop />
    <SmoothScroll>
      <Nav />
      <main>{children}</main>
      <Footer />
    </SmoothScroll>
  </>);
}

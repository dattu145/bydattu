import Link from 'next/link';
import { signOut } from './actions';
import { Logo } from './ui';

export default function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-[#e2ded5] bg-[#f3f1ec]/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 md:px-8">
        <Link href="/studio" className="flex items-center gap-3"><Logo /><span className="hidden font-mono text-[10px] uppercase tracking-[.22em] text-[#6b6b6b] sm:inline">/ studio</span></Link>
        <form action={signOut}><button className="font-mono text-[11px] uppercase tracking-[.18em] text-[#6b6b6b] hover:text-[#141414]">Sign out</button></form>
      </div>
    </header>
  );
}

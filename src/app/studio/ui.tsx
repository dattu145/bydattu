/* Small shared UI for studio + portal: site palette, hairlines, mono labels. */
import type { ReactNode } from 'react';

export const STATUS: Record<string, { label: string; cls: string }> = {
  planned: { label: 'Planned', cls: 'bg-[#e9e6df] text-[#555]' },
  building: { label: 'Building', cls: 'bg-[#dfe6f3] text-[#33558f]' },
  review: { label: 'In review', cls: 'bg-[#5377b6] text-white' },
  changes: { label: 'Changes requested', cls: 'bg-[#fbe3e1] text-[#b4261f]' },
  approved: { label: 'Approved', cls: 'bg-[#141414] text-white' },
  active: { label: 'Active', cls: 'bg-[#dfe6f3] text-[#33558f]' },
  completed: { label: 'Completed · balance due', cls: 'bg-[#fbe3e1] text-[#b4261f]' },
  paid: { label: 'Paid · delivered', cls: 'bg-[#141414] text-white' },
  archived: { label: 'Archived', cls: 'bg-[#e9e6df] text-[#555]' },
  new: { label: 'New', cls: 'bg-[#5377b6] text-white' },
  contacted: { label: 'Contacted', cls: 'bg-[#dfe6f3] text-[#33558f]' },
  converted: { label: 'Client', cls: 'bg-[#141414] text-white' },
};

export const Pill = ({ s }: { s: string }) => {
  const v = STATUS[s] || { label: s, cls: 'bg-[#e9e6df]' };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.14em] ${v.cls}`}>{v.label}</span>;
};

export const Eyebrow = ({ children }: { children: ReactNode }) =>
  <p className="mb-2 font-mono text-[11px] uppercase tracking-[.22em] text-[#5377b6]">{children}</p>;

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) =>
  <div className={`border-2 border-[#141414] bg-white shadow-[6px_6px_0_#5377b6] ${className}`}>{children}</div>;

export const input = 'w-full min-w-0 rounded-none border border-[#d9d4c9] bg-[#faf9f6] px-3 py-2.5 text-[15px] outline-none transition focus:border-[#141414] focus:bg-white';
export const btn = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#141414] px-5 py-2.5 text-[14px] font-medium text-white transition hover:bg-[#5377b6] disabled:opacity-40';
export const btnGhost = 'inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-[#141414] px-5 py-2.5 text-[14px] font-medium transition hover:bg-[#141414] hover:text-white disabled:opacity-40';
export const label = 'mb-1.5 block font-mono text-[10px] uppercase tracking-[.18em] text-[#6b6b6b]';

export const Logo = () => (
  <span className="inline-flex items-center gap-2.5">
    <span className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#e2ded5] bg-[#f3f1ec] text-[24px] font-semibold leading-none tracking-[-.06em]">d<span className="text-[#e5322d]">.</span></span>
    <span className="text-[18px] font-medium tracking-[-.03em]">bydattu<span className="text-[#e5322d]">.</span></span>
  </span>
);

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** an uploaded file: thumbnail for images, a chip for PDFs */
export const Att = ({ path, url, size = 'h-20 w-20' }: { path: string; url?: string; size?: string }) => {
  if (!url) return null;
  if (/\.pdf$/i.test(path)) return <a href={url} target="_blank" rel="noreferrer" className={`grid ${size} place-items-center border border-[#d9d4c9] bg-[#faf9f6] font-mono text-[11px] text-[#e5322d]`}>PDF ↗</a>;
  // eslint-disable-next-line @next/next/no-img-element
  return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt="" className={`${size} border border-[#eeebe4] object-cover`} /></a>;
};

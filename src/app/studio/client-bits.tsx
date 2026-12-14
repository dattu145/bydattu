'use client';
import { useState, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

/** submit button that shows a pending label while the server action runs */
export function Submit({ children, className, pending = 'Saving…', confirm: ask }: { children: ReactNode; className?: string; pending?: string; confirm?: string }) {
  const { pending: p } = useFormStatus();
  return <button className={className} disabled={p} onClick={e => { if (ask && !window.confirm(ask)) e.preventDefault(); }}>{p ? pending : children}</button>;
}

export function CopyLink({ url, phone, name, text = 'here is your project link. You can see progress, review pages and leave feedback here anytime:' }: { url: string; phone?: string | null; name: string; text?: string }) {
  const [done, setDone] = useState(false);
  const wa = `https://wa.me/${(phone || '').replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Hi ${name.split(' ')[0]}, ${text}\n${url}`)}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="max-w-full truncate border border-[#d9d4c9] bg-[#faf9f6] px-3 py-2 font-mono text-[12px]">{url}</code>
      <button type="button" onClick={() => { navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 1500); }}
        className="rounded-full border-[1.5px] border-[#141414] px-4 py-1.5 text-[13px] font-medium hover:bg-[#141414] hover:text-white">{done ? 'Copied ✓' : 'Copy'}</button>
      <a href={wa} target="_blank" rel="noreferrer" className="rounded-full bg-[#25d366] px-4 py-1.5 text-[13px] font-medium text-white hover:brightness-95">WhatsApp</a>
      <a href={url} target="_blank" rel="noreferrer" className="px-2 py-1.5 font-mono text-[11px] uppercase tracking-[.14em] text-[#6b6b6b] hover:text-[#141414]">Open ↗</a>
    </div>
  );
}

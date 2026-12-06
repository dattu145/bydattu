'use client';
import { useState } from 'react';
import { Att } from '../../ui';
import { adminMessage } from '../../actions';
import ChatComposer, { Quote, ReplyBtn, flash, type Opt, type ReplyTarget } from '@/components/ui/ChatComposer';

type M = { id: string; author: 'admin' | 'client'; body: string; date: string; reply: string | null; refs: { href: string; label: string }[]; seen: boolean; files: { path: string; url: string }[] };

export default function StudioChat({ projectId, messages, options, client }: { projectId: string; messages: M[]; options: Opt[]; client: string }) {
  const [reply, setReply] = useState<ReplyTarget>(null);
  const lastMine = [...messages].reverse().find(m => m.author === 'admin');
  const byId = (id: string | null) => (id ? messages.find(x => x.id === id) : undefined);
  const who = (a: string) => (a === 'admin' ? 'You' : client);
  return (
    <div className="border-2 border-[#141414] bg-white shadow-[6px_6px_0_#5377b6]">
      <div className="p-4 md:px-10">
        {!messages.length && <p className="mt-10 text-center text-[14px] text-[#999]">No messages yet. Say hello. The client gets an email if they&apos;re not on the portal.</p>}
        {messages.map((m, i) => (
          <div key={m.id}>{(i === 0 || messages[i - 1].date !== m.date) && <p className="my-4 text-center font-mono text-[10px] uppercase tracking-[.18em] text-[#999]">{m.date}</p>}
            <div className={`mb-2.5 max-w-[85%] ${m.author === 'admin' ? 'ml-auto text-right' : ''}`}>
              <div id={`msg-${m.id}`} className={`group relative inline-block px-4 py-2.5 text-left text-[14px] leading-relaxed ${m.author === 'admin' ? 'bg-[#141414] text-white' : 'bg-[#eef2f9]'}`}>
                <ReplyBtn side={m.author === 'admin' ? 'left' : 'right'} onClick={() => setReply({ id: m.id, who: who(m.author), body: m.body })} />
                {byId(m.reply) && <Quote who={who(byId(m.reply)!.author)} body={byId(m.reply)!.body} dark={m.author === 'admin'} onClick={() => flash(m.reply!)} />}
                {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                {m.files.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{m.files.map(f => <Att key={f.path} path={f.path} url={f.url} />)}</div>}
                {m.refs.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{m.refs.map(r => <a key={r.href + r.label} href={r.href} className={`rounded-full px-2.5 py-1 text-[12px] font-medium ${m.author === 'admin' ? 'bg-white/15 text-white' : 'bg-white text-[#33558f] hover:bg-[#dfe6f3]'}`}>@ {r.label} →</a>)}</div>}
              </div>
              {m.id === lastMine?.id && <p className="mt-0.5 font-mono text-[10px] text-[#999]">{m.seen ? 'Seen' : 'Delivered'}</p>}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-[#eeebe4] p-3">
        <ChatComposer options={options} placeholder="Message the client…  Type @ to mention a page or request" reply={reply} clearReply={() => setReply(null)}
          send={fd => { fd.set('project_id', projectId); return adminMessage(fd); }} />
      </div>
    </div>
  );
}

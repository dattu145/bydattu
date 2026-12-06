/* Email templates for the contact form (sent through Brevo).
   Table layout + inline styles so they render in Gmail, Outlook and Apple Mail.
   The logo is built from HTML (no image), so it shows even when images are blocked. */

export type Lead = { name: string; email: string; phone: string; type: string; budget: string; message: string };

const C = { stone: '#f3f1ec', ink: '#141414', blue: '#5377b6', red: '#e5322d', mute: '#6b6b6b', line: '#e2ded5' };
// the site's own type (Google Sans Flex + Space Mono) where the mail app loads web fonts (Apple Mail, iOS);
// clean system sans elsewhere (Gmail strips web fonts)
const FONT = `'Google Sans Flex','Google Sans','Space Grotesk',-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif`;
const MONO = `'Space Mono','SFMono-Regular',Menlo,Consolas,monospace`;
const FONTS_LINK = `<link href="https://fonts.googleapis.com/css2?family=Google+Sans+Flex:wght@300;400;500&family=Space+Grotesk:wght@300;400;500&family=Space+Mono&display=swap" rel="stylesheet">`;

/** headline in the site's style: medium weight, tight tracking, second line light and blue */
const headline = (a: string, b: string) => `<h1 style="margin:0 0 22px;font-family:${FONT};font-size:36px;line-height:1.08;font-weight:500;letter-spacing:-1.4px;color:#141414">${a}<br><span style="font-weight:300;color:#5377b6">${b}</span></h1>`;

export const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** the favicon mark: black "d" + red dot on a stone tile */
const logo = `
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
  <td style="width:44px;height:44px;background:${C.stone};border:1px solid ${C.line};border-radius:10px;text-align:center;vertical-align:middle;font-family:${FONT};font-size:30px;font-weight:600;line-height:44px;color:${C.ink};letter-spacing:-1.5px">d<span style="color:${C.red}">.</span></td>
  <td style="padding-left:12px;font-family:${FONT};font-size:21px;font-weight:500;color:${C.ink};letter-spacing:-.6px">bydattu<span style="color:${C.red}">.</span></td>
</tr></table>`;

const eyebrow = (t: string) => `<p style="margin:0 0 10px;font-family:${MONO};font-size:11px;letter-spacing:2.5px;text-transform:uppercase;color:${C.blue}">${t}</p>`;

function shell(title: string, body: string, footer: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${FONTS_LINK}</head>
<body style="margin:0;padding:0;background:${C.stone}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.stone}"><tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">
    <tr><td style="padding:0 4px 24px">${logo}</td></tr>
    <tr><td style="background:#ffffff;border:2px solid ${C.ink};box-shadow:8px 8px 0 ${C.blue};">
      <div style="height:10px;border-bottom:2px solid ${C.ink};background:repeating-linear-gradient(0deg,rgba(20,20,20,.45) 0 1px,transparent 1px 3px)"></div>
      <div style="padding:36px 32px;font-family:${FONT};color:${C.ink}">${body}</div>
    </td></tr>
    <tr><td style="padding:28px 4px 0;font-family:${FONT};font-size:13px;line-height:1.6;color:${C.mute}">${footer}</td></tr>
  </table>
</td></tr></table></body></html>`;
}

const row = (k: string, v: string) => `<tr>
  <td style="padding:12px 0;border-top:1px solid ${C.line};width:110px;vertical-align:top;font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:${C.mute}">${k}</td>
  <td style="padding:12px 0;border-top:1px solid ${C.line};font-size:15px;color:${C.ink}">${v}</td></tr>`;

const button = (href: string, label: string, dark = true) =>
  `<a href="${href}" style="display:inline-block;margin:0 8px 8px 0;padding:13px 24px;border-radius:999px;font-family:${FONT};font-size:14px;font-weight:500;letter-spacing:.2px;text-decoration:none;${dark ? `background:${C.ink};color:#ffffff` : `border:1.5px solid ${C.ink};color:${C.ink}`}">${label}</a>`;

/** to the person who filled the form */
export function clientEmail(l: Lead, phone: string, linktree: string) {
  const first = esc(l.name.split(' ')[0] || l.name);
  const body = `
    ${eyebrow('Request received')}
    ${headline(`Thanks for reaching out, ${first}.`, 'I&rsquo;ll call you soon.')}
    <p style="margin:0 0 14px;font-size:16px;line-height:1.7;color:#4a4a4a">Your project request has been received. I&rsquo;ll go through the details and <b>call you within a day</b> to talk it through, with first thoughts and a few questions.</p>
    <p style="margin:0 0 22px;font-size:16px;line-height:1.7;color:#4a4a4a">Here&rsquo;s a copy of what you sent:</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row('Project', esc(l.type))}${row('Budget', esc(l.budget))}${row('Message', esc(l.message).replace(/\n/g, '<br>'))}
    </table>
    <div style="margin-top:30px">
      ${phone ? button(`tel:${phone.replace(/[^\d+]/g, '')}`, `Call ${esc(phone)}`) : ''}${button(linktree, 'All my links ↗', !phone)}
    </div>`;
  const footer = `You&rsquo;re getting this because you sent a project request to bydattu.<br>
    Need to add something? Just reply to this email.${phone ? `<br>Phone: ${esc(phone)}` : ''}<br>
    <a href="${linktree}" style="color:${C.blue};text-decoration:none">linktr.ee/bydattu</a>`;
  return shell('Your request has been received', body, footer);
}

/** to the owner: the full requirement */
export function ownerEmail(l: Lead) {
  const tel = l.phone ? `<a href="tel:${l.phone.replace(/[^\d+]/g, '')}" style="color:${C.blue};text-decoration:none">${esc(l.phone)}</a>` : '<span style="color:#999">Not given</span>';
  const body = `
    ${eyebrow('New project request')}
    ${headline(`${esc(l.name)} wants a ${esc(l.type.toLowerCase())}.`, 'Call them within a day.')}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row('Name', esc(l.name))}
      ${row('Email', `<a href="mailto:${esc(l.email)}" style="color:${C.blue};text-decoration:none">${esc(l.email)}</a>`)}
      ${row('Phone', tel)}${row('Project', esc(l.type))}${row('Budget', esc(l.budget))}
    </table>
    <div style="margin:24px 0 0;padding:20px;background:${C.stone};border-left:3px solid ${C.blue};font-size:15px;line-height:1.65;color:#222">${esc(l.message).replace(/\n/g, '<br>')}</div>
    <div style="margin-top:28px">
      ${l.phone ? button(`tel:${l.phone.replace(/[^\d+]/g, '')}`, 'Call them') : ''}${button(`mailto:${esc(l.email)}?subject=${encodeURIComponent('Re: your ' + l.type.toLowerCase() + ' project')}`, 'Reply by email', !l.phone)}
    </div>`;
  return shell(`New request from ${esc(l.name)}`, body, `Sent from the contact form on bydattu. Reply goes straight to ${esc(l.email)}.`);
}

/* ───────── client portal mails ───────── */

/** to the client: items waiting for their review */
export function reviewEmail(clientName: string, project: string, items: string[], link: string) {
  const first = esc(clientName.split(' ')[0] || clientName);
  const n = items.length;
  const body = `
    ${eyebrow(`${n} ${n === 1 ? 'item' : 'items'} to review`)}
    ${headline(`Hi ${first}, new work is ready.`, esc(project))}
    <p style="margin:0 0 18px;font-size:16px;line-height:1.7;color:#4a4a4a">Have a look when you get a moment. Approve what you like, or leave a comment (and reference images) on anything you want changed.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items.map((t, i) => row(String(i + 1).padStart(2, '0'), esc(t))).join('')}</table>
    <div style="margin-top:30px">${button(link, 'Open your project ↗')}</div>`;
  return shell('New work to review', body, `This link is private to your project. Please don&rsquo;t forward it.`);
}

/** to the owner: client approved / asked for changes / commented */
export function activityEmail(client: string, project: string, what: string, detail: string, link: string) {
  const body = `
    ${eyebrow('Client activity')}
    ${headline(`${esc(client)} ${esc(what)}.`, esc(project))}
    ${detail ? `<div style="margin:0 0 8px;padding:20px;background:${C.stone};border-left:3px solid ${C.blue};font-size:15px;line-height:1.65;color:#222">${esc(detail).replace(/\n/g, '<br>')}</div>` : ''}
    <div style="margin-top:26px">${button(link, 'Open in studio ↗')}</div>`;
  return shell('Client activity', body, 'From your bydattu. studio.');
}

/** to the client: project closed, balance due */
export function completionEmail(clientName: string, project: string, balance: string, note: string, link: string, live?: string | null, supportDays?: number) {
  const first = esc(clientName.split(' ')[0] || clientName);
  const body = `
    ${eyebrow('Project complete')}
    ${headline(`${esc(project)} is done, ${first}.`, 'Thank you for building with me.')}
    <p style="margin:0 0 18px;font-size:16px;line-height:1.7;color:#4a4a4a">Everything has been delivered. To wrap up, please clear the remaining balance below. Your project page has a QR code to pay in seconds.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${row('Balance due', `<b style="font-size:20px">${esc(balance)}</b>`)}
      ${note ? row('How to pay', esc(note).replace(/\n/g, '<br>')) : ''}
      ${supportDays ? row('Support', `${supportDays} days of support (fixes and small changes) start once the payment is confirmed.`) : ''}
    </table>
    <div style="margin-top:30px">${button(link, 'Pay the balance ↗')}${live ? button(live, 'Visit your site', false) : ''}</div>`;
  return shell('Your project is complete', body, 'Questions about the payment? Just reply to this email.');
}

/** generic short notice: new chat message, new request, etc. */
export function noticeEmail(o: { eyebrow: string; title: string; sub: string; text?: string; link: string; cta: string; footer?: string }) {
  const body = `
    ${eyebrow(esc(o.eyebrow))}
    ${headline(esc(o.title), esc(o.sub))}
    ${o.text ? `<div style="margin:0 0 8px;padding:20px;background:${C.stone};border-left:3px solid ${C.blue};font-size:15px;line-height:1.65;color:#222">${esc(o.text).replace(/\n/g, '<br>')}</div>` : ''}
    <div style="margin-top:26px">${button(o.link, o.cta)}</div>`;
  return shell(o.title, body, o.footer || 'This link is private to your project. Please don&rsquo;t forward it.');
}

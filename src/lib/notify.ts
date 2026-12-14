/* What each activity entry says as a notification, for each side. */
type A = { kind: string; detail: string | null };

/** for you (client did something) */
export function adminText(a: A, client: string) {
  const d = a.detail ? `“${a.detail}”` : '';
  const t: Record<string, string> = {
    approved: `${client} approved ${d}`, changes: `${client} asked for changes on ${d}`, commented: `${client} commented on ${d}`,
    delivered: `${client} sent ${d}`, brief: `${client} sent the project brief`, call: `${client} wants to discuss the brief in person`,
    mention: `${client} mentioned ${a.detail || ''}`, message: a.detail ? `${client}: ${a.detail}` : `${client} sent a message`, paying: `${client} says the balance is paid ${d}`,
  };
  return t[a.kind];
}
export const ADMIN_KINDS = ['approved', 'changes', 'commented', 'delivered', 'brief', 'call', 'mention', 'message', 'paying'];

/** for the client (you did something); tab = where it leads */
export function clientText(a: A): { text: string; tab: string } | null {
  const d = a.detail || '';
  switch (a.kind) {
    case 'submitted': return { text: `Ready for your review: ${d}`, tab: 'pages' };
    case 'requested': return { text: `Needed from you: ${d}`, tab: 'needed' };
    case 'update': return { text: `New update: ${d}`, tab: 'overview' };
    case 'message': return { text: d ? `Dattu: ${d}` : 'New message from Dattu', tab: 'chat' };
    case 'live': return { text: 'Your site is live 🎉', tab: 'overview' };
    case 'completed': return { text: 'Your project is complete', tab: 'overview' };
    case 'extended': return { text: `Support extended (${d})`, tab: 'overview' };
    case 'paid': return { text: `Payment received, thank you! Support is on (${d})`, tab: 'overview' };
    case 'replied': return { text: `Dattu replied on ${d}`, tab: 'pages' };
    default: return null;
  }
}
export const CLIENT_KINDS = ['submitted', 'requested', 'update', 'message', 'live', 'completed', 'replied', 'extended', 'paid'];

/** brand workspaces: one line per entry, for whichever side reads it */
export function spaceText(a: A, who: string) {
  const d = a.detail || '';
  switch (a.kind) {
    case 'message': return `${who}: ${d}`;
    case 'approved': return `${who} approved “${d}”`;
    case 'changes': return `${who} asked for changes on “${d}”`;
    case 'review': return `Ready for your review: ${d}`;
    case 'shared': return `New: ${d}`;
    case 'numbers': return `Numbers updated: ${d}`;
    default: return d || a.kind;
  }
}

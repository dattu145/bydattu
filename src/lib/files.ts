/* File helpers shared by the studio and the portal. */
export const isImg = (p: string) => /\.(png|jpe?g|webp|gif|avif)$/i.test(p);
export const isVid = (p: string) => /\.(mp4|webm|mov|m4v)$/i.test(p);
/** stored as <project>/r/<uuid>/<name>; older files are just <project>/<uuid>.<ext> */
export const fileName = (p: string) => decodeURIComponent(p.split('/').pop() || p);
export const extOf = (p: string) => (p.split('.').pop() || '').toUpperCase().slice(0, 4);
/** things a client may send: anything except code/executables */
export const BLOCKED = /\.(exe|msi|bat|cmd|sh|ps1|js|mjs|html?|php|jar|apk|dll|scr|vbs)$/i;
export const safeName = (n: string) => n.normalize('NFKD').replace(/[^\w.\- ]+/g, '').replace(/\s+/g, '-').slice(-90) || 'file';
export const MAX_FILE = 50 * 1024 * 1024;

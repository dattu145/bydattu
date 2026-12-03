'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PROJECTS, SITE } from '@/content/site';

/* ────────────────────────────────────────────────────────────────────────────
   "WORLD 1-1": an original 4-tone LCD platformer that *is* the portfolio.
   ←/→ or A/D move · ↑/W/Space jump · ↓/Enter interact · Esc leaves the game.
   Bricks break from below, data blocks pop pixels, bugs can be stomped,
   every project is a billboard + door along the level, pages wait at the end.
   ──────────────────────────────────────────────────────────────────────────── */

const C = ['#141414', '#555550', '#a8a8a0', '#e8e8e2'];
const VH = 240, OY = 64, T = 16, ROWS = 11, GROUND = 9;
let VW = 384;   // logical width follows the viewport aspect (no cropping)
const FONT = "8px 'Press Start 2P', monospace";

type Door = { x: number; w: number; label: string; sub: string; year?: string; href: string; kind: 'project' | 'page' | 'goal' };
type Bug = { x: number; y: number; vx: number; dead: number; vy: number };
type Bit = { x: number; y: number; vx: number; vy: number; life: number; c: number; s: number };
type Coin = { x: number; y: number; vy: number; life: number; float?: boolean; taken?: boolean };

const BOT = [
  ['...XXXX...', '..X....X..', '.XXXXXXXX.', '.X.XX.XX.X', '.XXXXXXXX.', '..XXXXXX..', 'XX.X..X.XX', '...X..X...', '..XX..X...', '......XX..'],
  ['...XXXX...', '..X....X..', '.XXXXXXXX.', '.X.XX.XX.X', '.XXXXXXXX.', '..XXXXXX..', 'XX.X..X.XX', '...X..X...', '...X..XX..', '..XX......'],
  ['X..XXXX..X', 'X.X....X.X', '.XXXXXXXX.', '.X.XX.XX.X', '.XXXXXXXX.', '..XXXXXX..', '...X..X...', '..XX..XX..', '..........', '..........'],
];
const BUG = [
  ['..X....X..', '...X..X...', '..XXXXXX..', '.XX.XX.XX.', 'XXXXXXXXXX', 'X.XXXXXX.X', '..X....X..', '.X......X.'],
  ['..X....X..', '...X..X...', '..XXXXXX..', '.XX.XX.XX.', 'XXXXXXXXXX', 'X.XXXXXX.X', '...X..X...', '..X....X..'],
];

/* ── level ─────────────────────────────────────────────────────────────────── */
function buildLevel() {
  const W = 236;
  const g: string[][] = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  for (let x = 0; x < W; x++) { g[GROUND][x] = '#'; g[GROUND + 1][x] = '#'; }
  const gap = (a: number, n: number) => { for (let x = a; x < a + n; x++) { g[GROUND][x] = '.'; g[GROUND + 1][x] = '.'; } };
  const row = (y: number, a: number, s: string) => [...s].forEach((c, i) => { if (c !== ' ') g[y][a + i] = c; });
  const stair = (a: number, h: number, dir: 1 | -1) => { for (let i = 0; i < h; i++) for (let y = 0; y <= i; y++) g[GROUND - 1 - y][dir === 1 ? a + i : a + h - 1 - i] = '='; };

  row(5, 10, 'B?B'); row(5, 18, '?');
  gap(27, 2);
  row(5, 34, 'BB?BB'); row(2, 36, '?');
  stair(46, 3, 1);
  gap(58, 3);
  row(6, 63, '===='); row(4, 70, 'B??B');
  stair(84, 4, 1); gap(88, 2); stair(90, 4, -1);
  row(5, 104, '?B?B?');
  gap(118, 3);
  row(6, 122, '==='); row(3, 127, '===');
  row(5, 140, 'BBBB'); row(5, 146, '?');
  stair(160, 4, 1);
  gap(166, 2);
  row(5, 172, 'B?B');
  stair(222, 6, 1);

  const doors: Door[] = [];
  PROJECTS.forEach((p, i) => doors.push({ x: [22, 54, 98, 134][i % 4] * T + Math.floor(i / 4) * 40 * T, w: 3 * T, label: p.title, sub: p.client, year: p.year, href: `/work/${p.slug}`, kind: 'project' }));
  doors.push({ x: 182 * T, w: 3 * T, label: 'Skills', sub: 'What I make', href: '/services', kind: 'page' });
  doors.push({ x: 194 * T, w: 3 * T, label: 'About', sub: 'Who I am', href: '/about', kind: 'page' });
  doors.push({ x: 206 * T, w: 3 * T, label: 'Journal', sub: 'Notes & process', href: '/blog', kind: 'page' });
  doors.push({ x: 231 * T, w: 2 * T, label: 'Book a call', sub: SITE.email, href: '/contact', kind: 'goal' });

  const bugs: Bug[] = [16, 40, 66, 78, 110, 126, 150, 176, 200].map(t => ({ x: t * T, y: (GROUND - 1) * T, vx: -.45, dead: 0, vy: 0 }));
  const coins: Coin[] = [];
  [[30, 6], [31, 5], [32, 6], [64, 4], [65, 4], [66, 4], [123, 4], [124, 4], [128, 1], [129, 1], [168, 6]].forEach(([x, y]) => coins.push({ x: x * T + 4, y: y * T + 2, vy: 0, life: 1, float: true }));
  return { g, W, doors, bugs, coins };
}

/* ── drawing helpers ───────────────────────────────────────────────────────── */
function sprite(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, flip = false, col = C[0]) {
  ctx.fillStyle = col;
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === 'X') ctx.fillRect(Math.round(x + (flip ? r.length - 1 - i : i)), Math.round(y + j), 1, 1); }));
}
function tile(ctx: CanvasRenderingContext2D, c: string, x: number, y: number, t: number) {
  if (c === '#') {                      // ground: bricks with mortar
    ctx.fillStyle = C[1]; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C[0]; ctx.fillRect(x, y + 7, T, 1); ctx.fillRect(x, y + 15, T, 1);
    ctx.fillRect(x + ((y / T) % 2 ? 4 : 11), y, 1, 7); ctx.fillRect(x + ((y / T) % 2 ? 11 : 4), y + 8, 1, 7);
    ctx.fillStyle = C[2]; ctx.fillRect(x, y, T, 1);
  } else if (c === 'B') {               // breakable brick
    ctx.fillStyle = C[2]; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C[0];
    ctx.fillRect(x, y + 5, T, 1); ctx.fillRect(x, y + 10, T, 1); ctx.fillRect(x, y + 15, T, 1);
    ctx.fillRect(x + 5, y, 1, 5); ctx.fillRect(x + 12, y + 6, 1, 4); ctx.fillRect(x + 3, y + 11, 1, 4); ctx.fillRect(x + 10, y + 11, 1, 4);
    ctx.fillStyle = C[3]; ctx.fillRect(x, y, T, 1);
  } else if (c === '?' || c === 'U') {  // data block (◆ blinks) / used
    ctx.fillStyle = c === 'U' ? C[1] : C[2]; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C[0]; ctx.strokeStyle = C[0]; ctx.lineWidth = 1; ctx.strokeRect(x + .5, y + .5, T - 1, T - 1);
    [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 1, 1));
    if (c === '?') {
      ctx.fillStyle = Math.floor(t * 3) % 2 ? C[0] : C[1];
      ctx.fillRect(x + 7, y + 4, 2, 2); ctx.fillRect(x + 5, y + 6, 6, 2); ctx.fillRect(x + 4, y + 8, 8, 1); ctx.fillRect(x + 5, y + 9, 6, 2); ctx.fillRect(x + 7, y + 11, 2, 1);
    }
  } else if (c === '=') {               // solid stone block
    ctx.fillStyle = C[1]; ctx.fillRect(x, y, T, T);
    ctx.fillStyle = C[2]; ctx.fillRect(x + 1, y + 1, T - 3, 2); ctx.fillRect(x + 1, y + 1, 2, T - 3);
    ctx.fillStyle = C[0]; ctx.fillRect(x, y + T - 1, T, 1); ctx.fillRect(x + T - 1, y, 1, T);
  }
}
function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, col = C[0], align: CanvasTextAlign = 'left') {
  ctx.font = FONT; ctx.textAlign = align; ctx.textBaseline = 'top'; ctx.fillStyle = col; ctx.fillText(s.toUpperCase(), Math.round(x), Math.round(y));
}

/* ── component ─────────────────────────────────────────────────────────────── */
export default function PixelGame({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const [mode, setMode] = useState<'title' | 'play'>('title');
  const [door, setDoor] = useState<Door | null>(null);
  const modeRef = useRef(mode); modeRef.current = mode;
  const keys = useRef<Record<string, boolean>>({});
  const press = useRef<Record<string, boolean>>({});

  // keyboard: only captured while playing; Enter on the title screen starts the game
  useEffect(() => {
    const lenis = () => (globalThis as { __lenis?: { stop(): void; start(): void } }).__lenis;
    const map: Record<string, string> = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', KeyZ: 'j', ArrowDown: 'i', KeyS: 'i', Enter: 'i', Escape: 'esc' };
    const down = (e: KeyboardEvent) => {
      if (!active) return;
      if (modeRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); setMode('play'); lenis()?.stop(); }
        return;
      }
      const k = map[e.code]; if (!k) return;
      e.preventDefault();
      if (k === 'esc') { setMode('title'); lenis()?.start(); return; }
      if (!keys.current[k]) press.current[k] = true;
      keys.current[k] = true;
    };
    const up = (e: KeyboardEvent) => { const k = map[e.code]; if (k) keys.current[k] = false; };
    addEventListener('keydown', down); addEventListener('keyup', up);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); };
  }, [active]);
  useEffect(() => { if (!active && modeRef.current === 'play') { setMode('title'); (globalThis as { __lenis?: { start(): void } }).__lenis?.start(); } }, [active]);

  // game loop
  useEffect(() => {
    const cv = ref.current!; const ctx = cv.getContext('2d')!;
    const fit = () => { VW = Math.round(VH * cv.clientWidth / Math.max(1, cv.clientHeight)); cv.width = VW; cv.height = VH; ctx.imageSmoothingEnabled = false; };
    fit(); addEventListener('resize', fit);
    let L = buildLevel();
    const P = { x: 3 * T, y: (GROUND - 1) * T, vx: 0, vy: 0, w: 10, h: 10, ground: false, face: 1, anim: 0, lives: 3, inv: 0, check: 3 * T };
    let cam = 0, t = 0, score = 0, pixels = 0, shake = 0, last = performance.now(), raf = 0, near: Door | null = null, won = 0;
    const bits: Bit[] = [];
    const solid = (tx: number, ty: number) => { if (ty < 0) return false; if (ty >= ROWS) return false; const c = L.g[ty]?.[tx]; return c === '#' || c === 'B' || c === '?' || c === 'U' || c === '='; };
    const hit = (tx: number, ty: number) => {      // head-butt a block from below
      const c = L.g[ty]?.[tx];
      if (c === 'B') {
        L.g[ty][tx] = '.'; score += 50; shake = 4;
        for (let i = 0; i < 10; i++) bits.push({ x: tx * T + 8, y: ty * T + 8, vx: (Math.random() - .5) * 3, vy: -Math.random() * 4 - 1, life: 1, c: i % 2 ? 0 : 1, s: 2 + (i % 3) });
        L.bugs.forEach(b => { if (!b.dead && Math.abs(b.x + 5 - (tx * T + 8)) < 12 && Math.abs(b.y - (ty - 1) * T) < 8) { b.dead = 1; b.vy = -3; score += 100; } });
      } else if (c === '?') {
        L.g[ty][tx] = 'U'; L.coins.push({ x: tx * T + 4, y: ty * T - 4, vy: -4, life: 1 }); score += 100; pixels++; shake = 2;
      }
    };
    const reset = (full: boolean) => {
      if (full) { L = buildLevel(); score = 0; pixels = 0; P.lives = 3; P.check = 3 * T; won = 0; }
      P.x = P.check; P.y = (GROUND - 3) * T; P.vx = P.vy = 0; P.inv = 1.5;
    };

    const step = (dt: number) => {
      const k = keys.current, pr = press.current, playing = modeRef.current === 'play';
      t += dt;
      // title screen: the robot waits idle at the start until the player presses Enter
      const left = playing && k.l, right = playing && k.r, jump = playing && pr.j;
      const acc = P.ground ? .28 : .18, max = 2.1;
      if (left) { P.vx -= acc; P.face = -1; } else if (right) { P.vx += acc; P.face = 1; } else P.vx *= P.ground ? .78 : .95;
      P.vx = Math.max(-max, Math.min(max, P.vx));
      if (jump && P.ground) { P.vy = -6.3; P.ground = false; }
      if (playing && !k.j && P.vy < -2.5) P.vy += .35;               // variable jump height
      P.vy = Math.min(P.vy + .34, 7);
      // move X
      P.x += P.vx;
      const xs = P.vx > 0 ? P.x + P.w : P.x;
      for (const ty of [Math.floor(P.y / T), Math.floor((P.y + P.h - 1) / T)]) if (solid(Math.floor(xs / T), ty)) { P.x = P.vx > 0 ? Math.floor(xs / T) * T - P.w - .01 : (Math.floor(xs / T) + 1) * T; P.vx = 0; }
      P.x = Math.max(0, Math.min(L.W * T - P.w, P.x));
      // move Y
      P.y += P.vy; P.ground = false;
      const ys = P.vy > 0 ? P.y + P.h : P.y;
      const tys = Math.floor(ys / T);
      for (const tx of [Math.floor((P.x + 1) / T), Math.floor((P.x + P.w - 2) / T)]) {
        if (solid(tx, tys)) {
          if (P.vy > 0) { P.y = tys * T - P.h; P.ground = true; }
          else { P.y = (tys + 1) * T; hit(Math.floor((P.x + P.w / 2) / T), tys); }
          P.vy = 0; break;
        }
      }
      if (P.y > ROWS * T + 20) { P.lives--; shake = 6; if (P.lives <= 0) reset(true); else reset(false); }
      if (P.ground && Math.abs(P.vx) > .2) P.anim += Math.abs(P.vx) * .08;
      P.inv = Math.max(0, P.inv - dt);
      if (P.x > P.check + 20 * T && P.ground) P.check = Math.floor(P.x / T) * T;

      // bugs
      for (const b of L.bugs) {
        if (b.dead) { b.vy += .3; b.y += b.vy; b.dead += dt; continue; }
        if (Math.abs(b.x - P.x) > VW) continue;
        b.x += b.vx;
        const ahead = Math.floor((b.vx > 0 ? b.x + 10 : b.x) / T), foot = Math.floor((b.y + 8) / T);
        if (solid(ahead, Math.floor((b.y + 4) / T)) || !solid(ahead, foot)) b.vx *= -1;
        if (playing && P.inv <= 0 && P.x < b.x + 10 && P.x + P.w > b.x && P.y < b.y + 8 && P.y + P.h > b.y) {
          if (P.vy > 0 && P.y + P.h - b.y < 7) { b.dead = 1; b.vy = -2; P.vy = -4.5; score += 100; shake = 2; }
          else { P.lives--; P.inv = 1.5; P.vy = -4; P.vx = -P.face * 2.5; shake = 5; if (P.lives <= 0) reset(true); }
        }
      }
      // pixels (coins)
      for (const c of L.coins) {
        if (c.taken) continue;
        if (!c.float) { c.vy += .3; c.y += c.vy; c.life -= dt * 1.6; if (c.life <= 0) c.taken = true; continue; }
        if (P.x < c.x + 8 && P.x + P.w > c.x && P.y < c.y + 8 && P.y + P.h > c.y) { c.taken = true; pixels++; score += 50; }
      }
      for (const b of bits) { b.vy += .25; b.x += b.vx; b.y += b.vy; b.life -= dt * .9; }
      for (let i = bits.length - 1; i >= 0; i--) if (bits[i].life <= 0) bits.splice(i, 1);

      // doors
      near = L.doors.find(d => P.x + P.w > d.x && P.x < d.x + d.w && P.ground) ?? null;
      if (near?.kind === 'goal' && !won) { won = 1; score += 1000; }
      if (playing && pr.i && near) { (globalThis as { __lenis?: { start(): void } }).__lenis?.start(); router.push(near.href); }

      cam += (Math.max(0, Math.min(L.W * T - VW, P.x - VW * .38)) - cam) * .12;
      shake *= .85;
      for (const key in pr) pr[key] = false;
    };

    const draw = () => {
      const sx = Math.round(cam + (Math.random() - .5) * shake), sy = Math.round((Math.random() - .5) * shake);
      ctx.fillStyle = C[3]; ctx.fillRect(0, 0, VW, VH);
      // parallax: far skyline, near hills, clouds
      ctx.fillStyle = C[2];
      const base = OY + GROUND * T, n = Math.ceil(VW / 46) + 2, k0 = Math.floor(cam * .2 / 46);
      for (let i = -1; i < n; i++) { const x = i * 46 - ((cam * .2) % 46); const id = i + k0; const h = 30 + ((id * 37) % 5) * 9; ctx.fillStyle = C[2]; ctx.fillRect(x, base - h, 30, h); ctx.fillStyle = C[3]; for (let w = 0; w < 3; w++) for (let r = 0; r < h / 8 - 1; r++) if ((w + r + id) % 3) ctx.fillRect(x + 4 + w * 9, base - h + 4 + r * 8, 3, 3); }
      for (let i = -1; i < VW / 90 + 2; i++) { const x = i * 90 - ((cam * .1) % 90) + 20; ctx.fillStyle = C[2]; ctx.fillRect(x, OY + 10 + (i % 2) * 14, 28, 6); ctx.fillRect(x + 6, OY + 6 + (i % 2) * 14, 14, 4); }
      ctx.save(); ctx.translate(-sx, OY - sy);
      // doors / billboards (behind tiles)
      for (const d of L.doors) {
        if (d.x + 80 < cam || d.x - 80 > cam + VW) continue;
        const gy = GROUND * T;
        if (d.kind === 'goal') {
          ctx.fillStyle = C[0]; ctx.fillRect(d.x + 8, gy - 112, 2, 112);
          const fy = won ? gy - 108 : gy - 40;
          ctx.fillRect(d.x + 10, fy, 18, 10); ctx.fillStyle = C[3]; ctx.fillRect(d.x + 13, fy + 3, 3, 3);
          text(ctx, 'Book a call', d.x + 9, gy - 128, C[0], 'center');
          continue;
        }
        const sub = (d.kind === 'project' ? `${d.year} · ` : '') + d.sub;
        const bw = Math.max(76, Math.max(d.label.length, sub.length) * 8 + 16), bx = d.x + d.w / 2 - bw / 2, by = gy - 92;
        ctx.fillStyle = C[0]; ctx.fillRect(bx + 8, by + 30, 2, 62); ctx.fillRect(bx + bw - 10, by + 30, 2, 62);
        ctx.fillStyle = C[0]; ctx.fillRect(bx, by, bw, 32); ctx.fillStyle = near === d ? C[3] : C[2]; ctx.fillRect(bx + 2, by + 2, bw - 4, 28);
        text(ctx, d.label, bx + bw / 2, by + 6, C[0], 'center');
        text(ctx, sub, bx + bw / 2, by + 19, C[1], 'center');
        // door
        ctx.fillStyle = C[0]; ctx.fillRect(d.x + 8, gy - 28, 32, 28); ctx.fillStyle = near === d ? C[2] : C[1]; ctx.fillRect(d.x + 10, gy - 26, 28, 26);
        ctx.fillStyle = C[0]; ctx.fillRect(d.x + 23, gy - 26, 2, 26); ctx.fillRect(d.x + 32, gy - 14, 2, 2);
        if (near === d && Math.floor(t * 3) % 2) text(ctx, '▼', d.x + 24, gy - 42, C[0], 'center');
      }
      // tiles
      const t0 = Math.floor(cam / T) - 1;
      for (let y = 0; y < ROWS; y++) for (let x = t0; x < t0 + VW / T + 3; x++) { const c = L.g[y]?.[x]; if (c && c !== '.') tile(ctx, c, x * T, y * T, t); }
      // pixels
      for (const c of L.coins) if (!c.taken) { const w = Math.abs(Math.sin(t * 5 + c.x)) * 6 + 2; ctx.fillStyle = C[0]; ctx.fillRect(c.x + 4 - w / 2, c.y, w, 8); ctx.fillStyle = C[2]; ctx.fillRect(c.x + 4 - w / 2 + 1, c.y + 1, Math.max(0, w - 2), 6); }
      // bugs
      for (const b of L.bugs) if (b.y < ROWS * T + 20) sprite(ctx, b.dead ? BUG[0].slice(3) : BUG[Math.floor(t * 6) % 2], b.x, b.dead ? b.y + 3 : b.y, b.vx > 0);
      // player
      if (!(P.inv > 0 && Math.floor(t * 12) % 2)) sprite(ctx, BOT[!P.ground ? 2 : Math.floor(P.anim) % 2], P.x, P.y, P.face < 0);
      for (const b of bits) { ctx.fillStyle = C[b.c]; ctx.fillRect(Math.round(b.x), Math.round(b.y), b.s, b.s); }
      ctx.restore();
      // HUD
      text(ctx, 'Dattu×0' + Math.max(P.lives, 0), 12, 26); text(ctx, String(score).padStart(6, '0'), 12, 38);
      text(ctx, 'Pixels', VW * .36, 26); text(ctx, '◆×' + String(pixels).padStart(2, '0'), VW * .36, 38);
      text(ctx, 'World', VW * .62, 26); text(ctx, ' 1-1', VW * .62, 38);
      const tm = new Date(); text(ctx, 'Time', VW - 12, 26, C[0], 'right'); text(ctx, `${String(tm.getHours()).padStart(2, '0')}:${String(tm.getMinutes()).padStart(2, '0')}`, VW - 12, 38, C[0], 'right');
      // scanlines
      ctx.fillStyle = 'rgba(20,20,20,.05)'; for (let y = 0; y < VH; y += 2) ctx.fillRect(0, y, VW, 1);
    };

    const loop = (now: number) => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      // fixed 60Hz physics
      let acc = dt; while (acc > 0) { step(Math.min(acc, 1 / 60)); acc -= 1 / 60; }
      draw();
      setDoor(d => (d === near ? d : near));
      raf = requestAnimationFrame(loop);
    };
    document.fonts.load(FONT).finally(() => { raf = requestAnimationFrame(loop); });
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', fit); };
  }, [router]);

  const btn = 'w-14 h-14 border-[3px] border-[#141414] bg-[#a8a8a0] active:bg-[#555550] text-[#141414] text-lg select-none touch-none';
  const hold = (k: string) => ({
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); if (modeRef.current === 'title') setMode('play'); if (!keys.current[k]) press.current[k] = true; keys.current[k] = true; },
    onPointerUp: () => { keys.current[k] = false; }, onPointerLeave: () => { keys.current[k] = false; },
  });

  return (
    <div className="absolute inset-0 bg-[#e8e8e2] font-['Press_Start_2P'] uppercase text-[#141414]">
      <canvas ref={ref} className="absolute inset-0 w-full h-full" style={{ imageRendering: 'pixelated' }}
        onClick={() => { if (mode === 'title' && active) { setMode('play'); (globalThis as { __lenis?: { stop(): void } }).__lenis?.stop(); } }} />
      {mode === 'title' && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div className="text-center bg-[#e8e8e2]/90 border-[4px] border-[#141414] px-8 py-6 shadow-[8px_8px_0_#555550]">
            <p className="text-[clamp(14px,2.2vw,30px)] leading-[1.5]">World 1-1<br /><span className="text-[#555550]">The portfolio</span></p>
            <p className="mt-5 text-[clamp(9px,1vw,13px)] animate-[blink_1.1s_steps(2)_infinite]">▶ Press Enter to play</p>
            <p className="mt-4 text-[9px] leading-[2] text-[#555550]">← → move · ↑ / space jump<br />↓ / enter open · esc exit</p>
          </div>
        </div>
      )}
      {mode === 'play' && door && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[6vh] border-[4px] border-[#141414] bg-[#e8e8e2] px-5 py-3 text-[clamp(9px,.9vw,12px)] shadow-[6px_6px_0_#555550] pointer-events-none">
          {door.kind === 'project' ? 'Case study' : door.kind === 'goal' ? 'Goal' : 'Page'} · {door.label} — press ↓ / enter
        </div>
      )}
      {mode === 'play' && <p className="absolute right-4 bottom-4 text-[9px] text-[#555550] hidden md:block">esc · exit game</p>}
      <div className="md:hidden absolute bottom-4 inset-x-4 flex justify-between">
        <div className="flex gap-2"><button aria-label="Left" className={btn} {...hold('l')}>◀</button><button aria-label="Right" className={btn} {...hold('r')}>▶</button></div>
        <div className="flex gap-2"><button aria-label="Open" className={btn} {...hold('i')}>▼</button><button aria-label="Jump" className={btn} {...hold('j')}>▲</button></div>
      </div>
    </div>
  );
}

'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useWebGL } from './webgl';
import { sketchVert, sketchFrag } from './HeroBlob';
import Floor from './Floor';

/* The archive: a card-index cabinet modelled in Blender (public/models/cabinet.glb), one drawer per project,
   drawn in the pencil-sketch shader. Hover a drawer and it slides out while its project card rises;
   click to open the project. With no hover, the drawers take turns peeking open. */

type Label = { title: string; n: string; slug: string; tags: string[]; year: string; image?: string };
const SANS = '"Google Sans Flex", system-ui, sans-serif', MONO = 'ui-monospace, "SFMono-Regular", Menlo, monospace';

/** the index card in the drawer: just the file number and the brand, like a hand-filed label */
function paintCard(cv: HTMLCanvasElement, l: Label) {
  const g = cv.getContext('2d')!, W = cv.width, H = cv.height;
  g.fillStyle = '#f6f4ef'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(83,119,182,.3)'; g.lineWidth = 2;
  for (let y = H * .62; y < H; y += H * .12) { g.beginPath(); g.moveTo(W * .06, y); g.lineTo(W * .94, y); g.stroke(); }
  g.strokeStyle = 'rgba(192,80,77,.6)'; g.beginPath(); g.moveTo(0, H * .24); g.lineTo(W, H * .24); g.stroke();
  g.fillStyle = '#5377b6'; g.font = '500 ' + Math.round(H * .075) + 'px ' + MONO; g.fillText('No. ' + l.n, W * .07, H * .17);
  g.fillStyle = '#141414'; g.font = '500 ' + Math.round(H * .22) + 'px ' + SANS; g.fillText(l.title, W * .07, H * .5, W * .86);
}

const IMGS: Record<string, HTMLImageElement | null> = {};
function img(src?: string) {
  if (!src) return null;
  if (!(src in IMGS)) { IMGS[src] = null; const im = new Image(); im.onload = () => { IMGS[src] = im; }; im.src = src; }
  return IMGS[src];
}
const BLUE = '#5377b6', INK = '#141414', PAPER = '#f6f4ef';
function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function hatch(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, gap = 9, c = 'rgba(83,119,182,.45)') {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = c; g.lineWidth = 1.5;
  for (let k = -h; k < w; k += gap) { g.beginPath(); g.moveTo(x + k, y + h); g.lineTo(x + k + h, y); g.stroke(); }
  g.restore();
}
/** project media on the monitor: the real image when it exists, otherwise a live preview of the product */
function media(g: CanvasRenderingContext2D, W: number, H: number, l: Label, i: number, t: number) {
  // browser chrome
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  g.fillStyle = '#e6e3dc'; g.fillRect(0, 0, W, H * .1);
  [0, 1, 2].forEach(k => { g.fillStyle = 'rgba(20,20,20,.25)'; g.beginPath(); g.arc(W * .03 + k * 22, H * .05, 6, 0, 7); g.fill(); });
  rr(g, W * .3, H * .022, W * .4, H * .056, 14); g.fillStyle = PAPER; g.fill();
  g.fillStyle = 'rgba(20,20,20,.5)'; g.font = '500 ' + Math.round(H * .034) + 'px ' + MONO; g.textAlign = 'center';
  g.fillText(l.slug + '.com', W * .5, H * .062); g.textAlign = 'left';
  const top = H * .1, ch = H - top;
  const im = img(l.image);
  if (im) {
    const sc = Math.max(W / im.width, ch / im.height), dw = im.width * sc, dh = im.height * sc;
    g.drawImage(im, (W - dw) / 2 + Math.sin(t * .4) * 8, top + (ch - dh) / 2, dw, dh);
    return;
  }
  const S = (px: number) => Math.round(H * px);
  if (i === 0) {          // Aurora Voice: a live call, waveform breathing with the caller
    g.fillStyle = INK; g.font = '500 ' + S(.075) + 'px ' + SANS; g.fillText('Incoming call', W * .07, top + ch * .2);
    g.fillStyle = 'rgba(20,20,20,.5)'; g.font = '400 ' + S(.045) + 'px ' + SANS; g.fillText('Aurora is answering · 00:' + String(Math.floor(t % 60)).padStart(2, '0'), W * .07, top + ch * .3);
    const n = 48, bw = W * .86 / n;
    for (let k = 0; k < n; k++) {
      const a = (Math.sin(t * 3 + k * .45) * .5 + .5) * (Math.sin(t * 1.3 + k * .13) * .5 + .5);
      const h = ch * (.06 + a * .32); g.fillStyle = k % 6 ? BLUE : INK;
      rr(g, W * .07 + k * bw, top + ch * .62 - h / 2, bw * .55, h, 4); g.fill();
    }
    rr(g, W * .07, top + ch * .86, W * .2, ch * .08, 40); g.fillStyle = BLUE; g.fill();
    g.fillStyle = '#fff'; g.font = '500 ' + S(.038) + 'px ' + SANS; g.fillText('Book appointment', W * .09, top + ch * .915);
  } else if (i === 1) {   // Nocturne: product page with a turning bottle
    const cx = W * .3, cy = top + ch * .55, sw = Math.abs(Math.cos(t * .8)) * .6 + .4;
    rr(g, W * .06, top + ch * .08, W * .48, ch * .84, 18); g.fillStyle = '#ebe8e1'; g.fill();
    rr(g, cx - W * .07 * sw, cy - ch * .18, W * .14 * sw, ch * .42, 24); g.fillStyle = PAPER; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke();
    hatch(g, cx - W * .07 * sw, cy - ch * .18, W * .14 * sw, ch * .42, 8);
    rr(g, cx - W * .025, cy - ch * .29, W * .05, ch * .1, 6); g.fillStyle = INK; g.fill();
    g.fillStyle = INK; g.font = '500 ' + S(.07) + 'px ' + SANS; g.fillText('No. 7 — Night Iris', W * .6, top + ch * .3);
    g.fillStyle = 'rgba(20,20,20,.55)'; g.font = '400 ' + S(.042) + 'px ' + SANS; g.fillText('Eau de parfum · 50 ml', W * .6, top + ch * .4);
    g.fillText('Drag to turn the bottle', W * .6, top + ch * .48);
    rr(g, W * .6, top + ch * .62, W * .3, ch * .1, 40); g.fillStyle = INK; g.fill();
    g.fillStyle = '#fff'; g.font = '500 ' + S(.04) + 'px ' + SANS; g.fillText('Add to bag', W * .67, top + ch * .685);
  } else if (i === 2) {   // Atlas Ops: dashboard with a live line and moving fleet
    g.fillStyle = '#ebe8e1'; g.fillRect(0, top, W * .16, ch);
    for (let k = 0; k < 5; k++) { rr(g, W * .025, top + ch * (.1 + k * .1), W * .11, ch * .04, 6); g.fillStyle = k ? 'rgba(20,20,20,.15)' : BLUE; g.fill(); }
    ['On time', 'Trucks live', 'Alerts'].forEach((lab, k) => {
      const x = W * (.2 + k * .26); rr(g, x, top + ch * .07, W * .23, ch * .22, 14); g.strokeStyle = 'rgba(20,20,20,.15)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(20,20,20,.5)'; g.font = '400 ' + S(.035) + 'px ' + SANS; g.fillText(lab, x + 16, top + ch * .14);
      g.fillStyle = k === 2 ? BLUE : INK; g.font = '500 ' + S(.07) + 'px ' + SANS; g.fillText(['96%', String(120 + Math.floor(Math.sin(t) * 4)), '3'][k], x + 16, top + ch * .25);
    });
    const x0 = W * .2, y0 = top + ch * .38, cw = W * .48, chh = ch * .52;
    rr(g, x0, y0, cw, chh, 14); g.strokeStyle = 'rgba(20,20,20,.15)'; g.stroke();
    g.beginPath(); for (let k = 0; k <= 40; k++) { const x = x0 + 16 + k * (cw - 32) / 40, y = y0 + chh * (.6 - .3 * Math.sin(k * .3 + t) * Math.cos(k * .11)); k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = BLUE; g.lineWidth = 3; g.stroke();
    const mx = W * .71, mw = W * .25; rr(g, mx, y0, mw, chh, 14); g.fillStyle = '#ebe8e1'; g.fill(); hatch(g, mx, y0, mw, chh, 14, 'rgba(83,119,182,.18)');
    for (let k = 0; k < 6; k++) { g.fillStyle = k % 3 ? INK : BLUE; g.beginPath(); g.arc(mx + mw * (.15 + .7 * ((k * .37 + t * .05) % 1)), y0 + chh * (.2 + .6 * ((k * .61) % 1)), 6, 0, 7); g.fill(); }
  } else {                // Meridian: architecture gallery drifting in depth
    g.fillStyle = INK; g.font = '500 ' + S(.07) + 'px ' + SANS; g.fillText('Houses that hold the light', W * .06, top + ch * .16);
    [0, 1, 2].forEach(k => {
      const x = W * (.06 + k * .305), y = top + ch * .26, w = W * .27, h = ch * .64, dx = Math.sin(t * .6 + k) * 10;
      g.save(); rr(g, x, y, w, h, 12); g.clip();
      g.fillStyle = ['#e2e5ec', '#e9e5dc', '#e0e4ea'][k]; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(20,20,20,.08)'; g.fillRect(x, y + h * .78, w, h * .22);
      const bx = x + w * .18 + dx, bw = w * .64, by = y + h * (.3 + k * .06), bh = h * .48;
      g.fillStyle = PAPER; g.fillRect(bx, by, bw, bh); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(bx, by, bw, bh);
      hatch(g, bx, by, bw * .45, bh, 7); g.fillStyle = BLUE; g.fillRect(bx + bw * .55, by + bh * .2, bw * .3, bh * .3);
      g.restore();
    });
  }
}

/** the monitor: a little terminal. idle lists the archive, hover reads a file's metadata, opening shows a loader */
function paintScreen(cv: HTMLCanvasElement, l: Label | null, all: Label[], t: number, opening: boolean) {
  const g = cv.getContext('2d')!, W = cv.width, H = cv.height;
  g.fillStyle = '#eef0f4'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(83,119,182,.1)'; g.lineWidth = 1;
  for (let x = 0; x < W; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  if (opening && l) {
    const msg = 'Opening ' + l.title;
    g.font = '500 ' + Math.round(H * .1) + 'px ' + SANS; g.fillStyle = '#141414';
    const w = g.measureText(msg).width, x0 = (W - w - H * .16) / 2, y0 = H * .52;
    g.fillText(msg, x0, y0);
    // three dots in a travelling wave
    g.fillStyle = '#5377b6';
    for (let k = 0; k < 3; k++) { const lift = Math.max(0, Math.sin(t * 7 - k * .9)) * H * .04; g.beginPath(); g.arc(x0 + w + H * .04 + k * H * .05, y0 - H * .015 - lift, H * .014, 0, Math.PI * 2); g.fill(); }
    // progress hairline
    g.fillStyle = 'rgba(83,119,182,.2)'; g.fillRect(W * .3, H * .66, W * .4, 3);
    g.fillStyle = '#5377b6'; g.fillRect(W * .3, H * .66, W * .4 * Math.min(1, t / 2.2), 3);
    return;
  }
  if (l) { media(g, W, H, l, all.indexOf(l), t); return; }
  const lh = H * .11, x = W * .07; let y = H * .2;
  const line = (txt: string, c = 'rgba(20,20,20,.7)') => { g.fillStyle = c; g.fillText(txt, x, y); y += lh; };
  g.font = '500 ' + Math.round(H * .068) + 'px ' + MONO;
  line('~/archive $ ls', '#5377b6');
  all.forEach(f => line('  ' + f.n + '  ' + f.slug + '/'));
  line('');
  line('hover a drawer to preview', 'rgba(20,20,20,.4)');
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#5377b6'; g.fillRect(x, y - lh * .75, H * .028, lh * .8); }
}
type Props = { floor?: boolean; labels: Label[]; count: number; active: number | null; onHover: (i: number | null) => void; onPick: (i: number) => void };

function Model({ floor, labels, count, active, onHover, onPick }: Props) {
  const { scene } = useGLTF('/models/cabinet.glb');
  const { size, viewport, gl, camera } = useThree();
  const cam = useMemo(() => ({ look: new THREE.Vector3(), goal: new THREE.Vector3(), aim: new THREE.Vector3(), tmp: new THREE.Vector3() }), []);
  const shared = useMemo(() => ({ uTime: { value: 0 }, uMelt: { value: 1 }, uAssemble: { value: 0 }, uRes: { value: new THREE.Vector2() } }), []);
  const { obj, drawers, screen, floorY } = useMemo(() => {
    const s = scene.clone(true);
    s.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.material = new THREE.ShaderMaterial({ vertexShader: sketchVert, fragmentShader: sketchFrag, side: THREE.DoubleSide,
        uniforms: { ...shared, uMap: { value: null }, uHasMap: { value: 0 } } });
    });
    const b = new THREE.Box3().setFromObject(s), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    s.position.sub(c);
    const inner = new THREE.Group(); inner.add(s); const k = 3.9 / Math.max(sz.x, sz.y, sz.z); inner.scale.setScalar(k);
    const outer = new THREE.Group(); outer.add(inner);
    const drawers = Array.from({ length: 4 }, (_, i) => {
      const d = s.getObjectByName(`Drawer_${i}`)!, front = s.getObjectByName(`Front_${i}`)!, card = s.getObjectByName(`Card_${i}`)!;
      return { d, front, card, z0: d.position.z, y0: card.position.y, open: 0, lift: 0 };
    });
    drawers.forEach((w, i) => {
      const l = labels[i]; if (!l) return;
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 312; paintCard(cv, l);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(.8, .49), new THREE.MeshBasicMaterial({ map: t }));
      p.position.set(0, 0, .008); w.card.add(p);
    });
    const scr = s.getObjectByName('Screen') as THREE.Mesh | undefined;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 614;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;
    if (scr) scr.material = new THREE.MeshBasicMaterial({ map: tex });
    return { obj: outer, drawers, screen: { cv, tex, mesh: scr }, floorY: -sz.y * k / 2 };
  }, [scene, shared, labels]);

  const ptr = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const mv = (e: PointerEvent) => { ptr.current.x = e.clientX / innerWidth * 2 - 1; ptr.current.y = -(e.clientY / innerHeight * 2 - 1); };
    addEventListener('pointermove', mv, { passive: true });
    return () => removeEventListener('pointermove', mv);
  }, []);
  const born = useRef(-1), spin = useRef({ y: 0, v: 0, drag: false, x: 0 }), fly = useRef<{ i: number; t: number } | null>(null);
  useEffect(() => {
    const up = () => { spin.current.drag = false; document.body.style.cursor = ''; };
    const mv = (e: PointerEvent) => { const sp = spin.current; if (!sp.drag) return; const dx = (e.clientX - sp.x) / 180; sp.x = e.clientX; sp.y += dx; sp.v = dx; };
    addEventListener('pointerup', up); addEventListener('pointermove', mv);
    return () => { removeEventListener('pointerup', up); removeEventListener('pointermove', mv); };
  }, []);
  const scrPos = useMemo(() => new THREE.Vector3(), []);
  const lastPaint = useRef(-1);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    if (born.current < 0) born.current = t;
    shared.uTime.value = t;
    shared.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);
    shared.uMelt.value = Math.max(0, 1 - (t - born.current) / 1.6);
    const sp = spin.current; if (!sp.drag) { sp.y += sp.v; sp.v *= .94; sp.y = THREE.MathUtils.damp(sp.y, 0, sp.v ? .4 : 1.2, dt); }
    obj.rotation.y = THREE.MathUtils.damp(obj.rotation.y, -.5 + sp.y, 6, dt);
    obj.rotation.x = THREE.MathUtils.damp(obj.rotation.x, .12, 4, dt);
    obj.position.y = Math.sin(t * .8) * .04;
    const opening = !!fly.current;
    if (fly.current && fly.current.t < 0) fly.current.t = t;
    if (t - lastPaint.current > (opening ? 1 / 40 : active !== null ? 1 / 24 : 1 / 8)) {
      lastPaint.current = t;
      const i = fly.current?.i ?? active;
      paintScreen(screen.cv, i !== null ? labels[i] : null, labels, opening ? t - fly.current!.t : t, opening);
      screen.tex.needsUpdate = true;
    }
    // macro camera: a slow handheld drift close to the cabinet; on hover it pushes in on that drawer
    const focus = fly.current?.i ?? active;
    if (opening && screen.mesh) {
      screen.mesh.getWorldPosition(scrPos);
      cam.aim.copy(scrPos).add(cam.tmp.set(-.35, -.35, 0));
      cam.goal.set(scrPos.x + .9, scrPos.y + .45, scrPos.z + 4.4);
    } else if (focus !== null && drawers[focus]) {
      drawers[focus].front.getWorldPosition(cam.tmp);
      cam.aim.copy(cam.tmp).multiplyScalar(.35).add(cam.goal.set(0, .1, 0));
      cam.goal.set(cam.tmp.x * .25 + ptr.current.x * .3, cam.tmp.y + 1.2, cam.tmp.z + 8.6);
    } else {
      cam.aim.set(Math.sin(t * .23) * .3, -.25, 0);
      cam.goal.set(Math.sin(t * .17) * 1.6 + ptr.current.x * .5, .8 + Math.sin(t * .29) * .25 + ptr.current.y * .3, 10.4 + Math.sin(t * .13) * .5);
    }
    const k = opening ? 2.6 : focus !== null ? 2.2 : 1.1;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, cam.goal.x, k, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, cam.goal.y, k, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, cam.goal.z, k, dt);
    cam.look.lerp(cam.aim, 1 - Math.exp(-k * dt));
    camera.lookAt(cam.look);
    // idle: drawers peek open in turn
    const idle = active === null ? Math.floor(t / 2.6) % count : -1;
    drawers.forEach((w, i) => {
      if (i >= count) return;
      const goal = fly.current?.i === i ? .6 : active === i ? 1 : idle === i ? .35 : 0;
      w.open = THREE.MathUtils.damp(w.open, goal, 6, dt);
      w.lift = THREE.MathUtils.damp(w.lift, active === i ? 1 : 0, 5, dt);
      w.d.position.z = w.z0 + w.open * 1.2;
      const f = 0;
      w.card.position.y = w.y0 + w.lift * .5 + f * 1.6;
      w.card.rotation.x = -w.lift * .5 - f * .8;
    });
  });

  const which = (o: THREE.Object3D | null) => { for (; o; o = o.parent) { const m = /^Drawer_(\d)$/.exec(o.name); if (m) return +m[1]; } return null; };
  // first drawer along the ray (the carcass around the openings shouldn't steal the hover)
  const hit = (xs: { object: THREE.Object3D }[]) => { for (const x of xs.slice(0, 4)) { const i = which(x.object); if (i !== null) return i; } return null; };
  return (
    <primitive object={obj}
      onPointerMove={(e: { stopPropagation: () => void; intersections: { object: THREE.Object3D }[] }) => { e.stopPropagation(); const i = hit(e.intersections); onHover(i !== null && i < count ? i : null); gl.domElement.style.cursor = i !== null && i < count ? 'pointer' : ''; }}
      onPointerOut={() => { onHover(null); gl.domElement.style.cursor = ''; }}
      onPointerDown={(e: { clientX: number }) => { spin.current.drag = true; spin.current.x = e.clientX; spin.current.v = 0; }}
      onClick={(e: { intersections: { object: THREE.Object3D }[]; delta: number }) => { const i = hit(e.intersections); if (e.delta > 6 || i === null || i >= count || fly.current) return; fly.current = { i, t: -1 }; onHover(i); setTimeout(() => onPick(i), 2600); }}>
      {floor && <Floor y={floorY} />}
    </primitive>
  );
}

export default function Cabinet(props: Props) {
  const ok = useWebGL();
  if (!ok) return null;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.2, 7], fov: 32 }} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}><Model {...props} /></Suspense>
    </Canvas>
  );
}
useGLTF.preload('/models/cabinet.glb');

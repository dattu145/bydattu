'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MODELS } from '@/content/site';
import { useWebGL } from './webgl';

/** Light hero: warm paper ground; a raymarched liquid-gold form with an engraving filter (line screen
 *  whose stroke weight follows the shading, like an etched coin); and a Sketchfab microchip (parts kept
 *  separate in Blender) drawn as a pencil sketch, which flies in and assembles itself as you scroll. */
const CAM_Z = 3.4, FOCAL = 1.55;
const FOV = THREE.MathUtils.radToDeg(2 * Math.atan(.5 / FOCAL));
export const PAPER = 'vec3(.955, .945, .925)';

export const NOISE = /* glsl */ `
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a * vn(p); p = p * 2.03 + 1.7; a *= .5; } return v; }
  // hand-off to the next section: soft uneven fade, like mist clearing
  float fadeMask(vec2 frag, vec2 res, float k){
    float n = fbm(frag / res.y * 1.6) * .5 + frag.y / res.y * .5;
    return smoothstep(k * 1.5 - .45, k * 1.5 + .05, n);
  }
`;

/** Hero blob look. 'engraved' = the original blue line-screen blob (revert to this to undo the filter).
 *  'pencil' = graphite cross-hatching on paper, 'dots' = flat, even dot grid (no shine), 'grid' = blue grid that thickens in shadow. */
export const BLOB_FILTER: 'engraved' | 'pencil' | 'dots' | 'grid' = 'dots';
const FILTER_ID = { engraved: 0, pencil: 1, dots: 2, grid: 3 }[BLOB_FILTER];

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const frag = /* glsl */ `
  precision highp float;
  #define FILTER ${FILTER_ID}
  uniform float uTime, uScroll, uMelt, uOff;
  uniform vec2 uRes, uMouse; uniform sampler2D uText;
  varying vec2 vUv;
  ${NOISE}
  float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float map(vec3 p){
    float t = uTime * .45, sp = uScroll;
    float spread = 1. + sp * 2.;
    p.xz *= rot(t * .3 + sp * 1.5);
    p.xy *= rot(.2 * sin(t * .5));
    vec3 m = vec3(uMouse * vec2(1.4, .9), 0.);
    float d = length(p - m * .35) - .62 * (1. - sp * .35);
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      vec3 c = vec3(sin(t * (.7 + fi * .13) + fi * 1.7), cos(t * (.6 + fi * .11) + fi * 2.3) * .7, sin(t * .5 + fi * 3.1) * .6) * .62 * spread;
      d = smin(d, length(p - c) - (.36 - fi * .04), .45 - sp * .3);
    }
    return d + .02 * sin(p.x * 6. + t * 2.) * sin(p.y * 5. - t * 1.6) * sin(p.z * 6. + t);
  }
  vec3 nrm(vec3 p){ vec2 e = vec2(.0015, 0.);
    return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx))); }
  float studio(vec3 r){
    float c = .05;
    c += smoothstep(.88, .99, 1. - abs(r.x * .9 - .45)) * smoothstep(-.4, .6, r.y) * 1.2;
    c += smoothstep(.9, .99, 1. - abs(r.x + .55)) * smoothstep(-.3, .6, r.y) * .9;
    c += smoothstep(.3, .95, r.y) * .5 + smoothstep(.0, -.8, r.y) * .8 + smoothstep(.2, 1., r.z) * .3;
    return c;
  }
  void main(){
    vec2 uv = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
    // paper: warm off-white, fibre grain, faint vignette
    vec3 paper = ${PAPER} - fbm(gl_FragCoord.xy * .35) * .035 - dot(uv, uv) * .04;
    vec3 col = paper;
    vec2 ruv = uv - vec2(uOff, 0.);
    vec3 ro = vec3(0., 0., ${CAM_Z.toFixed(2)}), rd = normalize(vec3(ruv, -${FOCAL.toFixed(2)}));
    float t = 0., d; bool hit = false;
    for (int i = 0; i < 72; i++) { d = map(ro + rd * t); if (d < .001) { hit = true; break; } t += d * .9; if (t > 7.) break; }
    if (hit) {
      vec3 p = ro + rd * t, n = nrm(p), r = reflect(rd, n);
      float L = clamp(studio(r) * .8, 0., 1.);
      vec2 g = gl_FragCoord.xy;
      float rim = pow(1. - max(dot(n, -rd), 0.), 3.);
      #if FILTER == 0
      vec3 gold = mix(vec3(.2, .3, .55), vec3(.78, .86, 1.), L);
      // engraving filter: diagonal line screen; strokes thicken in the shadows (etched-coin look)
      float lines = abs(fract((g.x * .7 + g.y * .7) / 6. + n.x * 1.5) - .5) * 2.;
      float ink = smoothstep(L - .25, L + .25, lines * .9);
      col = mix(gold, vec3(.1, .15, .32), ink * .5);
      col += (hsh(g + fract(uTime)) - .5) * .04;                            // print grain
      col = mix(col, vec3(.1, .16, .34), rim * .5);
      #else
      // shade with a soft key light so the form reads, then translate tone into marks on paper
      float tone = clamp(L * .75 + max(dot(n, normalize(vec3(-.5, .7, .6))), 0.) * .45, 0., 1.);
      vec2 w = g + vec2(fbm(g * .02 + uTime * .05), fbm(g * .02 + 7.)) * 6.;   // hand wobble
      #if FILTER == 1
      // pencil: up to three hatch layers, added as the tone gets darker; graphite with a blue under-layer
      float h1 = abs(fract((w.x + w.y) / 7.) - .5) * 2.;
      float h2 = abs(fract((w.x - w.y) / 7.) - .5) * 2.;
      float h3 = abs(fract((w.y * .9 + w.x * .25) / 5.) - .5) * 2.;
      float m = smoothstep(.72, .6, tone) * smoothstep(.55, .25, h1)
              + smoothstep(.5, .38, tone) * smoothstep(.5, .2, h2)
              + smoothstep(.3, .18, tone) * smoothstep(.45, .15, h3);
      m = clamp(m, 0., 1.) * (.75 + .25 * hsh(floor(w / 3.)));
      col = mix(paper, vec3(.33, .43, .62), m * .35);                       // blue wash under the graphite
      col = mix(col, vec3(.16, .16, .18), m * .7);
      // sketched contour: a dark band at the silhouette
      col = mix(col, vec3(.12, .12, .14), smoothstep(.45, .8, rim) * .85);
      #elif FILTER == 2
      // dot grid: a straight, even grid of dots with no shine. Size only follows a soft matte light, kept in a
      // narrow range so there are no bright highlight patches; the silhouette gets slightly bigger dots
      float matte = max(dot(n, normalize(vec3(-.4, .6, .7))), 0.);
      vec2 cell = g / 9.;
      float dr = length(fract(cell) - .5), size = mix(.34, .2, matte) + smoothstep(.4, .9, rim) * .1;
      float dotm = smoothstep(size + .05, size - .03, dr);
      col = mix(paper, vec3(.27, .38, .66), dotm);
      #else
      // grid: blue graph-paper lines that thicken in shadow, bent by the surface normal
      vec2 q = (w + n.xy * 14.) / 12.;
      vec2 e = abs(fract(q) - .5);
      float th = .5 - (1. - tone) * .18 - .03;
      float gm = smoothstep(th - .04, th, max(e.x, e.y));
      col = mix(paper, vec3(.29, .4, .68), gm * (.35 + (1. - tone) * .65));
      col = mix(col, vec3(.12, .17, .34), smoothstep(.5, .85, rim) * .8);
      #endif
      col += (hsh(g + fract(uTime)) - .5) * .03;                            // paper grain
      #endif
    }
    // this canvas sits ABOVE the hero text: transparent on paper, so the DOM text shows there; on the blob the
    // text and buttons are redrawn in pure white from a mask of the DOM layout (uText)
    float a = hit ? 1. : 0.;
    #if FILTER == 0
    if (hit) col = mix(col, vec3(1.), texture2D(uText, vUv).a);
    #else
    if (hit) col = mix(col, vec3(.08, .08, .09), texture2D(uText, vUv).a);
    #endif
    // exit: the engraving unravels. Each diagonal stroke is erased on its own clock, sweeping corner to
    // corner, and the erase front glows like a hot etching line
    float keep = 1.;
    if (uMelt > 0.) {
      vec2 q = gl_FragCoord.xy;
      float id = floor((q.x * .7 + q.y * .7) / 4.5);
      float th = (q.x / uRes.x * .6 + (1. - q.y / uRes.y) * .4) * .55 + hsh(vec2(id, 3.)) * .25 + fbm(q * .01) * .2;
      float m = uMelt * 1.3 - .1;
      keep = smoothstep(m - .05, m, th);
      float burn = smoothstep(.05, 0., abs(th - m));
      col = mix(col, vec3(.55, .55, .56), burn * (hit ? .9 : .5));
      a = max(a * keep, burn * .5); keep = 1.;
    }
    gl_FragColor = vec4(col, a * keep);
  }
`;

/* pencil sketch: graphite hatching on paper. Stroke density follows the lighting; the chip's own texture
   detail is traced as darker lines, plus a contour where surfaces turn away. Hatches live in screen space. */
export const sketchVert = /* glsl */ `
  varying vec3 vN, vV; varying vec2 vUv;
  void main(){
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.);
    vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
export const sketchFrag = /* glsl */ `
  uniform sampler2D uMap; uniform float uHasMap, uTime, uMelt, uAssemble; uniform vec2 uRes;
  varying vec3 vN, vV; varying vec2 vUv;
  ${NOISE}
  float hatch(vec2 g, float ang, float spacing, float dark){
    vec2 d = vec2(cos(ang), sin(ang));
    float wob = vn(g * .02) * 2.;                                         // hand wobble
    float v = abs(fract((dot(g, d) + wob) / spacing) - .5) * 2.;
    return smoothstep(1. - dark * .9, 1. - dark * .9 + .25, 1. - v);
  }
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    if (dot(n, v) < 0.) n = -n;
    float diff = max(dot(n, normalize(vec3(.4, .8, .5))), 0.) * .75 + .25;
    float tex = uHasMap > .5 ? dot(texture2D(uMap, vUv).rgb, vec3(.3, .59, .11)) : .7;
    float tone = clamp(diff * (.7 + tex * .6), 0., 1.);                   // 1 = light paper, 0 = deep graphite
    vec2 g = gl_FragCoord.xy;
    float dark = 1. - tone;
    float ink = hatch(g, .8, 6., dark);
    ink = max(ink, hatch(g, -.75, 7., smoothstep(.35, .9, dark)));          // cross-hatch in the shadows
    ink = max(ink, hatch(g, 1.57, 5., smoothstep(.65, 1., dark)) * .8);
    float edgeTex = uHasMap > .5 ? smoothstep(.08, .25, length(vec2(dFdx(tex), dFdy(tex))) * 6.) : 0.;
    float contour = smoothstep(.35, .1, dot(n, v));
    ink = max(ink, max(edgeTex * .85, contour));
    ink *= .75 + .25 * vn(g * .7);                                         // graphite grain
    vec3 paper = ${PAPER}, graphite = vec3(.17, .17, .19);
    vec3 col = mix(paper, graphite, ink * .7);
    if (fadeMask(gl_FragCoord.xy, uRes, uMelt) < .5) discard;
    gl_FragColor = vec4(col, 1.);
  }
`;

function Chip({ melt, scroll, offX }: { melt: React.MutableRefObject<number>; scroll: React.MutableRefObject<number>; offX: number }) {
  const { scene } = useGLTF(MODELS.chip.file);
  const g = useRef<THREE.Group>(null!);
  const { size, viewport, pointer } = useThree();
  const shared = useMemo(() => ({ uTime: { value: 0 }, uMelt: { value: 0 }, uAssemble: { value: 0 }, uRes: { value: new THREE.Vector2() } }), []);
  const { obj, parts } = useMemo(() => {
    const s = scene.clone(true);
    const parts: { o: THREE.Object3D; home: THREE.Vector3; dir: THREE.Vector3; spin: THREE.Euler; delay: number }[] = [];
    let i = 0;
    s.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      m.material = new THREE.ShaderMaterial({
        vertexShader: sketchVert, fragmentShader: sketchFrag, side: THREE.DoubleSide,
        uniforms: { ...shared, uMap: { value: src.map ?? null }, uHasMap: { value: src.map ? 1 : 0 } },
      });
      const k = i++, a = k * 2.399;                                       // golden-angle scatter
      parts.push({
        o: m, home: m.position.clone(),
        // scattered layers float above the board and fan out sideways (kept clear of the camera and the headline)
        dir: new THREE.Vector3(Math.abs(Math.cos(a)) * (.5 + (k % 5) * .18), .35 + (k % 7) * .22, Math.sin(a) * (.4 + (k % 3) * .15) - .3),
        spin: new THREE.Euler((k % 4 - 1.5) * .35, (k % 5 - 2) * .4, (k % 3 - 1) * .3), delay: (k % 12) / 12 * .45,
      });
    });
    const b = new THREE.Box3().setFromObject(s), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    s.position.sub(c);
    const w = new THREE.Group(); w.add(s); w.scale.setScalar(2.2 / Math.max(sz.x, sz.z));
    return { obj: w, parts };
  }, [scene, shared]);
  const asm = useRef(0);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime, sp = scroll.current;
    shared.uTime.value = t; shared.uMelt.value = melt.current;
    shared.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);
    // scroll assembles the chip: scattered at the top of the page, fully built by ~45% of the hero
    asm.current = THREE.MathUtils.damp(asm.current, THREE.MathUtils.smoothstep(sp, 0, .45), 6, dt);
    for (const p of parts) {
      const k = THREE.MathUtils.clamp((asm.current - p.delay) / (1 - .45), 0, 1);
      const e = 1 - Math.pow(1 - k, 3), u = 1 - e;                         // ease-out: parts settle softly
      p.o.position.set(p.home.x + p.dir.x * u, p.home.y + p.dir.y * u + Math.sin(t + p.delay * 9) * .02 * u, p.home.z + p.dir.z * u);
      p.o.rotation.set(p.spin.x * u, p.spin.y * u, p.spin.z * u);
    }
    const gr = g.current;
    gr.position.set(offX + .65 + pointer.x * .06, -.45 + Math.sin(t * .4) * .03, 1.05);
    gr.rotation.x = THREE.MathUtils.damp(gr.rotation.x, .55 + pointer.y * .06, 3, dt);
    gr.rotation.y = THREE.MathUtils.damp(gr.rotation.y, .35 + pointer.x * .08 + Math.sin(t * .2) * .04, 3, dt);
  });
  return <group ref={g}><primitive object={obj} /></group>;
}

function Blob({ scroll, melt, offX }: { scroll: React.MutableRefObject<number>; melt: React.MutableRefObject<number>; offX: number }) {
  const { size, viewport, pointer } = useThree();
  const u = useMemo(() => ({ uTime: { value: 0 }, uScroll: { value: 0 }, uMelt: { value: 0 }, uOff: { value: 0 }, uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2() }, uText: { value: null as THREE.CanvasTexture | null } }), []);
  // text mask: every element marked [data-blobmask] is redrawn into an offscreen canvas each frame (it moves with scroll)
  const mask = useMemo(() => {
    const c = document.createElement('canvas');
    return { c, ctx: c.getContext('2d')!, tex: null as THREE.CanvasTexture | null };
  }, [u]);
  const drawMask = () => {
    const dpr = viewport.dpr, { c, ctx } = mask;
    const W = Math.round(size.width * dpr), H = Math.round(size.height * dpr);
    // GPU texture storage is fixed at first upload, so a new size needs a new texture
    if (!mask.tex || c.width !== W || c.height !== H) {
      c.width = W; c.height = H; mask.tex?.dispose();
      mask.tex = new THREE.CanvasTexture(c); mask.tex.minFilter = THREE.LinearFilter; mask.tex.generateMipmaps = false;
      u.uText.value = mask.tex;
    }
    const tex = mask.tex;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const host = (ctx.canvas as HTMLCanvasElement) && document.querySelectorAll<HTMLElement>('[data-blobmask]');
    host.forEach(el => {
      const cs = getComputedStyle(el); let op = 1;
      for (let e: HTMLElement | null = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      if (op < .01) return;
      ctx.globalAlpha = op; ctx.globalCompositeOperation = 'source-over';
      const box = el.getBoundingClientRect();
      if (el.dataset.blobmask === 'fill' || el.dataset.blobmask === 'stroke') {
        const rr = box.height / 2;
        ctx.beginPath(); ctx.roundRect(box.x, box.y, box.width, box.height, rr);
        if (el.dataset.blobmask === 'fill') ctx.fill(); else { ctx.lineWidth = 1.2; ctx.stroke(); }
      }
      // words: draw each text node word by word at its laid-out position
      const knock = el.dataset.blobmask === 'fill';
      ctx.globalCompositeOperation = knock ? 'destination-out' : 'source-over';
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        const ps = getComputedStyle(n.parentElement!);
        ctx.font = `${ps.fontWeight} ${ps.fontSize} ${ps.fontFamily}`; ctx.textBaseline = 'alphabetic'; (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = ps.letterSpacing === 'normal' ? '0px' : ps.letterSpacing;
        const re = /\S+/g; let m: RegExpExecArray | null; const rg = document.createRange();
        while ((m = re.exec(n.data))) {
          rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const b = rg.getBoundingClientRect(); if (!b.width) continue;
          const fm = ctx.measureText(m[0]);
          const asc = fm.fontBoundingBoxAscent, desc = fm.fontBoundingBoxDescent;
          ctx.fillText(m[0], b.x, b.y + (b.height - (asc + desc)) / 2 + asc);
        }
      }
      void cs;
    });
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
  };
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, depthWrite: false, depthTest: false, transparent: true }), [u]);
  useFrame((_, dt) => {
    u.uTime.value += dt;
    u.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);
    u.uMouse.value.lerp(pointer, .05);
    u.uScroll.value = THREE.MathUtils.damp(u.uScroll.value, Math.max(0, scroll.current - .45) * 1.8, 5, dt);   // drops split only after the chip is built
    u.uMelt.value = melt.current;
    if (scroll.current < .7) drawMask();
    u.uOff.value = offX / (CAM_Z / FOCAL);
  });
  return <mesh frustumCulled={false} material={mat} renderOrder={-1}><planeGeometry args={[2, 2]} /></mesh>;
}

function Scene({ scroll }: { scroll: React.MutableRefObject<number> }) {
  const { size } = useThree();
  const asp = size.width / size.height;
  const offX = asp > 1.2 ? .38 * Math.min(asp - 1, 1) * (CAM_Z / FOCAL) : 0;
  const melt = useRef(0);
  useFrame((_, dt) => { melt.current = THREE.MathUtils.damp(melt.current, THREE.MathUtils.smoothstep(scroll.current, .55, 1), 8, dt); });
  return (<>
    <Blob scroll={scroll} melt={melt} offX={offX} />
  </>);
}

export default function HeroBlob({ scroll }: { scroll: React.MutableRefObject<number> }) {
  const ok = useWebGL();
  if (!ok) return <div className="absolute inset-0" style={{ background: 'radial-gradient(40% 40% at 60% 50%, rgba(227,197,138,.35), transparent 70%), #f3f1ec' }} />;
  return (
    <Canvas dpr={[1, 1.25]} camera={{ position: [0, 0, CAM_Z], fov: FOV, near: .05 }} gl={{ antialias: true, alpha: true, premultipliedAlpha: false }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined} eventPrefix="client">
      <Scene scroll={scroll} />
    </Canvas>
  );
}
useGLTF.preload(MODELS.chip.file);

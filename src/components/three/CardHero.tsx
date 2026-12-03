'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { SITE } from '@/content/site';

const W = 4.6, H = W * (928 / 1695); // matches card-front.png / card-back.png
const D = "'Space Grotesk Variable', sans-serif", M = "'Space Mono', monospace";

/** Obsidian card faces, painted to canvas. */
function paint(side: 'front' | 'back') {
  const CW = 2048, CH = Math.round(CW * 0.57), c = document.createElement('canvas');
  c.width = CW; c.height = CH;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, CW, CH);
  bg.addColorStop(0, '#151517'); bg.addColorStop(1, '#09090a');
  g.fillStyle = bg; g.fillRect(0, 0, CW, CH);
  g.globalAlpha = .05; g.strokeStyle = '#f4f5f7';
  for (let x = 0; x < CW; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, CH); g.stroke(); }
  for (let y = 0; y < CH; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(CW, y); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#f4f5f7';
  const ls = (v: string) => { (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = v; };
  if (side === 'front') {
    g.font = `500 64px ${D}`; g.fillText('bydattu.', 120, 190);
    g.font = `400 28px ${M}`; g.globalAlpha = .5; g.fillText('PORTFOLIO — 2026', CW - 480, 190); g.globalAlpha = 1;
    g.font = `500 200px ${D}`; ls('-10px');
    g.fillText('Datta', 110, 700); g.fillText('Vignesh', 110, 890);
    ls('0px');
    g.font = `300 52px ${D}`; g.globalAlpha = .6; g.fillText(SITE.role, 122, 1000);
    g.font = `400 30px ${M}`; g.globalAlpha = .45; g.fillText(`${SITE.email}   ·   ${SITE.domain}`, 122, 1080);
  } else {
    g.font = `500 130px ${D}`; g.fillText("Let's build", 120, 360);
    g.font = `300 130px ${D}`; g.globalAlpha = .55; g.fillText('something rare.', 120, 500); g.globalAlpha = .7;
    g.font = `400 34px ${M}`;
    [SITE.email, SITE.domain, ...SITE.socials.map(s => s.label.toLowerCase())].forEach((t, i) => g.fillText(`→ ${t}`, 124, 700 + i * 66));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const NOISE = /* glsl */ `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
  // burn order: starts at the lower-right corner, tongues of fire shaped by fbm
  float burnField(vec2 uv){ return fbm(uv * vec2(5., 3.)) * .55 + (1. - uv.x) * .3 + uv.y * .25; }
`;

/* ─── card: dissolves into a halftone dot screen at its edge ─── */
const paperVert = /* glsl */ `
  uniform float uBurn, uTime;
  varying vec2 vUv; varying vec3 vN, vView; varying float vField;
  ${NOISE}
  void main(){
    vUv = uv;
    vField = burnField(uv);
    vec3 p = position;
    float t = uBurn * 1.25 - .05;
    float near = smoothstep(.2, 0., vField - t) * step(t, vField);
    p.z += near * .12 * sin(uv.x * 12. + uTime * 2.);           // the loosening edge flutters slightly
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const paperFrag = /* glsl */ `
  uniform sampler2D uFront, uBack; uniform float uBurn, uTime;
  varying vec2 vUv; varying vec3 vN, vView; varying float vField;
  ${NOISE}
  void main(){
    float t = uBurn * 1.25 - .05;
    float d = vField - t;
    if (d < 0.) discard;
    // halftone band: within .14 of the edge the card is only a grid of shrinking dots
    vec2 grid = vUv * vec2(${(W * 22).toFixed(1)}, ${(H * 22).toFixed(1)});
    vec2 cell = fract(grid) - .5;
    float radius = smoothstep(0., .14, d) * .75;
    if (d < .14 && length(cell) > radius) discard;
    vec3 base = gl_FrontFacing ? texture2D(uFront, vUv).rgb : texture2D(uBack, vec2(1. - vUv.x, vUv.y)).rgb;
    vec3 n = normalize(gl_FrontFacing ? vN : -vN);
    float fres = pow(1. - abs(dot(n, vView)), 3.);
    vec3 col = base + vec3(.85, .82, .78) * fres * .18;          // obsidian glass rim
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
  }
`;

/* ─── loose ink dots: break off the edge and fall ─── */
const ashVert = /* glsl */ `
  uniform float uBurn, uTime;
  attribute vec2 aUv; attribute float aRand;
  varying float vLife;
  ${NOISE}
  void main(){
    float f = burnField(aUv);
    float t = uBurn * 1.25 - .05;
    float age = (t - f) * 5.;
    vLife = (age > 0. && age < 1.) ? 1. - age : 0.;
    vec3 p = vec3((aUv.x - .5) * ${W.toFixed(2)}, (aUv.y - .5) * ${H.toFixed(2)}, 0.);
    float a = max(age, 0.);
    p.y -= a * a * (1.6 + aRand * 1.6);                 // gravity
    p.x += (aRand - .5) * a * .7 + sin(a * 5. + aRand * 30.) * .05;
    p.z += a * (aRand - .3) * .8;
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_PointSize = (vLife > 0. ? (4. + aRand * 7.) : 0.) / -mv.z * 6.;
    gl_Position = projectionMatrix * mv;
  }
`;
const ashFrag = /* glsl */ `
  varying float vLife;
  void main(){
    float d = length(gl_PointCoord - .5); if (d > .5 || vLife <= 0.) discard;
    gl_FragColor = vec4(vec3(.85), smoothstep(.5, .35, d) * min(1., vLife * 1.5));
  }
`;

function Card({ burn }: { burn: React.MutableRefObject<number> }) {
  const group = useRef<THREE.Group>(null!);
  const flip = useRef(0);
  const { pointer } = useThree();
  const [ready, setReady] = useState(false);
  const u = useMemo(() => ({ uFront: { value: null as THREE.Texture | null }, uBack: { value: null as THREE.Texture | null }, uBurn: { value: 1 }, uTime: { value: 0 } }), []);
  const paper = useMemo(() => new THREE.ShaderMaterial({ vertexShader: paperVert, fragmentShader: paperFrag, uniforms: u, side: THREE.DoubleSide }), [u]);
  const ash = useMemo(() => new THREE.ShaderMaterial({ vertexShader: ashVert, fragmentShader: ashFrag, uniforms: u, transparent: true, depthWrite: false }), [u]);
  const ashGeo = useMemo(() => {
    const n = 9000, uv = new Float32Array(n * 2), r = new Float32Array(n), pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { uv[i * 2] = Math.random(); uv[i * 2 + 1] = Math.random(); r[i] = Math.random(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aRand', new THREE.BufferAttribute(r, 1));
    return g;
  }, []);

  useEffect(() => {
    let alive = true;
    const L = new THREE.TextureLoader();
    const load = (src: string) => L.loadAsync(src).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
    Promise.all([load('/card/card-front.png'), load('/card/card-back.png')]).then(([f, b]) => {
      if (!alive) return;
      u.uFront.value = f; u.uBack.value = b; setReady(true);
    }).catch(() => {
      if (!alive) return;
      u.uFront.value = paint('front'); u.uBack.value = paint('back'); setReady(true);
    });
    return () => { alive = false; };
  }, [u]);

  useFrame((_, dt) => {
    u.uTime.value += dt;
    u.uBurn.value = THREE.MathUtils.damp(u.uBurn.value, burn.current, 4, dt);
    const g = group.current; if (!g) return;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, flip.current * Math.PI + pointer.x * .22, 4, dt);
    g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -pointer.y * .16, 4, dt);
    g.position.y = Math.sin(u.uTime.value * .7) * .04;
  });

  if (!ready) return null;
  return (
    <group ref={group}>
      <mesh material={paper} onClick={() => { flip.current = flip.current ? 0 : 1; }}
        onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
        <planeGeometry args={[W, H, 220, 130]} />
      </mesh>
      <points geometry={ashGeo} material={ash} frustumCulled={false} />
    </group>
  );
}

/** `burn` 1 = all ash, 0 = whole card. */
export default function CardHero({ burn }: { burn: React.MutableRefObject<number> }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6.2], fov: 40 }} gl={{ antialias: true, alpha: true }}>
      <Card burn={burn} />
    </Canvas>
  );
}

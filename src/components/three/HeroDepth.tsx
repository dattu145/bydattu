'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

/** "Datta Vignesh" rendered in WebGL.
 *  - cursor is a liquid lens: letters bulge and refract around it, with a chromatic split that grows with speed
 *  - on scroll the name shears into horizontal slices that slide apart, then dissolves away */
const D = "'Space Grotesk Variable', 'Space Grotesk', sans-serif";

function paint(w: number, h: number, dpr: number) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  const fs = w * .24;
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${-fs * .03}px`;
  g.fillStyle = '#f2f2f5';
  g.font = `500 ${fs}px ${D}`; g.textBaseline = 'alphabetic';
  g.fillText('Datta', w * .02, h * .13 + fs * .74);
  const base = h * .96 - fs * .2;
  g.font = `300 ${fs}px ${D}`; const esh = g.measureText('esh').width;
  g.fillStyle = '#8b8b98'; g.fillText('esh', w * .98 - esh, base);
  g.font = `500 ${fs}px ${D}`; const vign = g.measureText('Vign').width;
  g.fillStyle = '#f2f2f5'; g.fillText('Vign', w * .98 - esh - vign, base);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  return t;
}

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const frag = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uTime, uSpeed, uSlice, uFade;
  uniform vec2 uRes, uMouse, uVel;
  varying vec2 vUv;
  float hash(float n){ return fract(sin(n * 91.345) * 47453.21); }
  void main(){
    float asp = uRes.x / uRes.y;
    vec2 uv = vUv;
    vec2 p = (uv - .5) * vec2(asp, 1.), m = uMouse * .5 * vec2(asp, 1.);
    vec2 d = p - m; float r = length(d);

    // liquid lens around the cursor + a wake dragged along the pointer's motion
    float lens = exp(-r * r * 14.);
    uv -= d / vec2(asp, 1.) * lens * .22;
    uv -= uVel * exp(-r * r * 6.) * .06;
    uv.y += sin(uv.x * 18. + uTime * 2.) * lens * .006;

    // scroll: shear into slices that slide apart
    float row = floor(uv.y * 26.);
    float dir = mod(row, 2.) * 2. - 1.;
    uv.x += dir * (.2 + hash(row) * .8) * uSlice * .35;

    // chromatic split, stronger near cursor and when moving fast
    float ca = (.002 + lens * .012) * (1. + uSpeed * 4.) + uSlice * .01;
    vec4 cr = texture2D(uTex, uv + vec2(ca, 0.));
    vec4 cg = texture2D(uTex, uv);
    vec4 cb = texture2D(uTex, uv - vec2(ca, 0.));
    vec3 col = vec3(cr.r, cg.g, cb.b);
    float a = max(max(cr.a, cg.a), cb.a);
    // gold sheen where the lens bends the letters
    col = mix(col, vec3(.89, .77, .54) * (col + .2), lens * .55);
    // slices thin out toward the end
    float keep = step(hash(row + 7.), 1. - uSlice * .6);
    gl_FragColor = vec4(col, a * uFade * mix(1., keep, uSlice));
  }
`;

function Name({ scroll }: { scroll: React.MutableRefObject<number> }) {
  const { size, pointer, viewport } = useThree();
  const u = useMemo(() => ({
    uTex: { value: null as THREE.Texture | null }, uTime: { value: 0 }, uSpeed: { value: 0 }, uSlice: { value: 0 }, uFade: { value: 1 },
    uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(5, 5) }, uVel: { value: new THREE.Vector2() },
  }), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, transparent: true, depthWrite: false }), [u]);
  const last = useRef(new THREE.Vector2());

  useEffect(() => {
    let alive = true;
    document.fonts.load(`500 100px ${D}`).catch(() => null).then(() => document.fonts.load(`300 100px ${D}`)).catch(() => null).then(() => {
      if (!alive) return;
      u.uTex.value?.dispose();
      u.uTex.value = paint(size.width, size.height, Math.min(viewport.dpr, 2));
    });
    return () => { alive = false; };
  }, [size.width, size.height, viewport.dpr, u]);

  useFrame((_, dt) => {
    const s = scroll.current;
    u.uTime.value += dt;
    u.uRes.value.set(size.width, size.height);
    u.uMouse.value.lerp(pointer, .12);
    const v = pointer.clone().sub(last.current);
    u.uVel.value.lerp(v.multiplyScalar(1 / Math.max(dt, 1e-3) * .05), .15);
    u.uSpeed.value = THREE.MathUtils.damp(u.uSpeed.value, Math.min(u.uVel.value.length(), 1), 4, dt);
    last.current.copy(pointer);
    const slice = THREE.MathUtils.smoothstep(s, .22, .45);
    u.uSlice.value = THREE.MathUtils.damp(u.uSlice.value, slice, 6, dt);
    const fade = s < .3 ? 1 : s < .42 ? 1 - (s - .3) / .12 * .86 : s < .75 ? .14 : Math.max(0, .14 * (1 - (s - .75) / .25));
    u.uFade.value = THREE.MathUtils.damp(u.uFade.value, fade, 6, dt);
  });

  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

export default function HeroDepth({ scroll }: { scroll: React.MutableRefObject<number> }) {
  return (
    <Canvas dpr={[1, 2]} gl={{ antialias: false, alpha: true }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined} eventPrefix="client">
      <Name scroll={scroll} />
    </Canvas>
  );
}

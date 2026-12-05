'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MODELS } from '@/content/site';
import { useWebGL } from './webgl';
import { sketchVert, sketchFrag } from './HeroBlob';

/* Chip look. 'light' = airy white porcelain with blue rims and blue-traced detail (current).
   'sketch' = the original cream pencil-hatching shader. Flip this to revert. */
const CHIP_SHADER: 'light' | 'sketch' = 'light';

const lightFrag = /* glsl */ `
  uniform sampler2D uMap; uniform float uHasMap, uTime; uniform vec2 uRes;
  varying vec3 vN, vV; varying vec2 vUv;
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    if (dot(n, v) < 0.) n = -n;
    vec3 L = normalize(vec3(.4, .9, .5));
    float diff = max(dot(n, L), 0.);
    float spec = pow(max(dot(reflect(-L, n), v), 0.), 40.);
    float tex = uHasMap > .5 ? dot(texture2D(uMap, vUv).rgb, vec3(.3, .59, .11)) : .7;
    float edge = uHasMap > .5 ? smoothstep(.06, .22, length(vec2(dFdx(tex), dFdy(tex))) * 6.) : 0.;
    float rim = pow(1. - max(dot(n, v), 0.), 4.);
    vec3 white = vec3(.97, .972, .975), shade = vec3(.78, .81, .87), blue = vec3(.325, .467, .714), sky = vec3(.62, .72, .89);
    vec3 col = mix(shade, white, diff * .75 + .15);
    // parts with no texture of their own get a cool steel-blue body so they never read as white-on-white
    col = mix(col, vec3(.72, .78, .88) * (.75 + .3 * diff), (1. - uHasMap) * .7);
    col = mix(col, sky, smoothstep(.35, .05, tex) * .18);                                    // darker texture areas pick up a pale blue
    // fine engraved hatching in the shaded areas (screen space, like the hero's drawn look)
    vec2 g = gl_FragCoord.xy;
    float h1 = smoothstep(.55, .85, abs(fract((g.x + g.y) / 5.) - .5) * 2.);
    float h2 = smoothstep(.55, .85, abs(fract((g.x - g.y) / 6.) - .5) * 2.);
    float dark = 1. - diff;
    col = mix(col, blue, h1 * smoothstep(.15, .7, dark) * .35 + h2 * smoothstep(.55, 1., dark) * .3);
    col = mix(col, blue, clamp(edge * .7 + rim * .45, 0., 1.));               // circuitry + silhouettes traced in blue
    float sweep = smoothstep(.0, .5, sin(gl_FragCoord.x * .004 - gl_FragCoord.y * .002 + uTime * .6) * .5 + .5);
    col += spec * .35 + sweep * .03;                                           // soft highlight + slow light sweep
    gl_FragColor = vec4(col, 1.);
  }
`;

/** Construction section: the pencil-sketch microchip builds itself layer by layer. Every part travels
 *  straight down its stacking axis only, in order; a macro camera glides between close-ups of the places
 *  where parts are landing, then pulls back to reveal the finished chip. Driven by scroll (0..1). */

// camera path in chip space (board lies flat on XZ, layers stack along +Y). [progress, position, target]
const SHOTS: [number, [number, number, number], [number, number, number]][] = [
  [0.00, [0, 4.2, 3.6], [0, 0, 0]],              // establishing: the whole board
  [0.24, [-1.9, 1.6, 2.1], [-.8, 0, .2]],        // closer: left side, first layers landing
  [0.48, [1.9, 1.5, 1.6], [.8, 0, -.2]],         // closer: right side
  [0.72, [.4, 1.9, 2.1], [0, .05, 0]],           // the core settling in
  [1.00, [0, 3.6, 3.3], [0, 0, 0]],              // the finished chip
];
const ease = (x: number) => x * x * (3 - 2 * x);
function shotAt(p: number, pos: THREE.Vector3, tgt: THREE.Vector3) {
  let i = 0; while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
  const [p0, a, ta] = SHOTS[i], [p1, b, tb] = SHOTS[i + 1];
  const k = ease(THREE.MathUtils.clamp((p - p0) / (p1 - p0), 0, 1));
  pos.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
  tgt.set(ta[0] + (tb[0] - ta[0]) * k, ta[1] + (tb[1] - ta[1]) * k, ta[2] + (tb[2] - ta[2]) * k);
}

function Build({ progress }: { progress: React.MutableRefObject<number> }) {
  const { scene } = useGLTF(MODELS.chip.file);
  const { camera, size, viewport, pointer } = useThree();
  const shared = useMemo(() => ({ uTime: { value: 0 }, uMelt: { value: 0 }, uAssemble: { value: 0 }, uRes: { value: new THREE.Vector2() } }), []);
  const { obj, parts } = useMemo(() => {
    const s = scene.clone(true);
    const parts: { o: THREE.Object3D; home: number; lift: number; start: number }[] = [];
    const meshes: THREE.Mesh[] = [];
    s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) meshes.push(m); });
    // build order: lowest layers first, so the stack grows upward (die + frame land last)
    const low = (m: THREE.Mesh) => new THREE.Box3().setFromObject(m).min.y;
    meshes.sort((a, b) => low(a) - low(b));
    meshes.forEach((m, k) => {
      const src = m.material as THREE.MeshStandardMaterial;
      m.material = new THREE.ShaderMaterial({
        vertexShader: sketchVert, fragmentShader: CHIP_SHADER === 'light' ? lightFrag : sketchFrag, side: THREE.DoubleSide,
        uniforms: { ...shared, uMap: { value: src.map ?? null }, uHasMap: { value: src.map ? 1 : 0 } },
      });
      parts.push({ o: m, home: m.position.y, lift: 1.2 + k * .06, start: (k / meshes.length) * .72 });
    });
    const b = new THREE.Box3().setFromObject(s), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    s.position.sub(c);
    const w = new THREE.Group(); w.add(s); w.scale.setScalar(4 / Math.max(sz.x, sz.z));
    // home positions are in the model's own space; lift is in that space too
    parts.forEach(p => { p.lift /= w.scale.x; });
    return { obj: w, parts };
  }, [scene, shared]);
  const p = useRef(0), pos = useMemo(() => new THREE.Vector3(), []), tgt = useMemo(() => new THREE.Vector3(), []), look = useMemo(() => new THREE.Vector3(), []);
  useFrame((st, dt) => {
    shared.uTime.value = st.clock.elapsedTime;
    shared.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);
    p.current = THREE.MathUtils.damp(p.current, progress.current, 6, dt);
    // each part drops straight down (Y only) inside its own window, easing into place
    for (const q of parts) {
      const k = THREE.MathUtils.clamp((p.current - q.start) / .16, 0, 1);
      const e = 1 - Math.pow(1 - k, 4);
      q.o.position.y = q.home + q.lift * (1 - e);
      q.o.visible = k > 0;
    }
    shotAt(p.current, pos, tgt);
    camera.position.lerp(pos.add(new THREE.Vector3(pointer.x * .08, pointer.y * .05, 0)), 1 - Math.exp(-6 * dt));
    look.lerp(tgt, 1 - Math.exp(-6 * dt));
    camera.lookAt(look);
    // portrait screens: widen the lens so the chip fits the narrow frame instead of filling past its edges
    const cam = camera as THREE.PerspectiveCamera, fov = size.width < size.height ? Math.min(60, 30 * Math.sqrt(size.height / size.width)) : 30;
    if (Math.abs(cam.fov - fov) > .1) { cam.fov = fov; cam.updateProjectionMatrix(); }
  });
  return <primitive object={obj} />;
}

export default function ChipBuild({ progress }: { progress: React.MutableRefObject<number> }) {
  const ok = useWebGL();
  if (!ok) return null;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 3.4, 3], fov: 30, near: .02 }} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}><Build progress={progress} /></Suspense>
    </Canvas>
  );
}

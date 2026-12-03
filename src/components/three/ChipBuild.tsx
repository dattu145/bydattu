'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MODELS } from '@/content/site';
import { useWebGL } from './webgl';
import { sketchVert, sketchFrag } from './HeroBlob';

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
        vertexShader: sketchVert, fragmentShader: sketchFrag, side: THREE.DoubleSide,
        uniforms: { ...shared, uMap: { value: src.map ?? null }, uHasMap: { value: src.map ? 1 : 0 } },
      });
      parts.push({ o: m, home: m.position.y, lift: 1.2 + k * .06, start: .04 + (k / meshes.length) * .7 });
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

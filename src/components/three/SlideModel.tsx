'use client';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Float, useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Canvas } from './PausableCanvas';
import { sketchFrag } from './HeroBlob';

/* finer strokes: the hatch grid runs at ~2x density so small parts read clean instead of noisy */
const fineFrag = sketchFrag.replace(/hatch\(g,/g, 'hatch(g * 2.2,')
  // light, on-theme palette: clean white paper, soft slate strokes, the brand blue tinting the shadows and outlines
  .replace(/vec3 paper = [^;]+;\s*vec3 col = [^;]+;/, `vec3 paper = vec3(.985, .988, .995) - (1. - tone) * vec3(.05, .035, 0.);
    vec3 ink2 = mix(vec3(.36, .38, .43), vec3(.326, .467, .714), smoothstep(.45, 1., dark) * .55 + contour * .3);
    vec3 col = mix(paper, ink2, ink * .62);`);

/* pencil look (graphite hatching on paper, the hero chip's original shader) with skinning, so rigged models still bend */
const pencilVert = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  varying vec3 vN, vV; varying vec2 vUv;
  void main(){
    vUv = uv;
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.);
    vN = normalize(mat3(modelMatrix) * objectNormal); vV = cameraPosition - w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/* The capabilities stage: each slide is one small composed scene built from several models (a shop booth
   with a cart, sale sign and shoes; a desk of computers; ...). Every model keeps its texture with a thin
   blue wireframe over it. The whole set rises in when the slide changes, sways gently and leans to the cursor. */

export type Item = { src: string; pos: [number, number, number]; size: number; rotY?: number; rig?: 'robot'; look?: 'pencil'; plain?: boolean; pin?: boolean };

function Piece({ src, pos, size, rotY = 0, rig, look, plain }: Item) {
  const { scene, animations } = useGLTF(src);
  const obj = useMemo(() => {
    const s = skClone(scene);   // skeleton-aware: a plain clone leaves skinned meshes bound to the original bones
    const meshes: THREE.Mesh[] = [];
    s.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    // the wire overlay thins out on dense models so it stays a fine mesh instead of flooding them blue
    const tris = meshes.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0);
    const wire = new THREE.MeshBasicMaterial({ color: '#5377b6', wireframe: true, transparent: true, depthWrite: false, opacity: THREE.MathUtils.clamp(.16 * 6000 / tris, .025, .16) });
    if (look === 'pencil') {
      const uni = { uTime: { value: 0 }, uMelt: { value: 0 }, uAssemble: { value: 0 }, uRes: { value: new THREE.Vector2(1000, 1000) } };
      meshes.forEach(m => {
        const src = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.MeshStandardMaterial;
        m.material = new THREE.ShaderMaterial({ vertexShader: pencilVert, fragmentShader: fineFrag, side: THREE.DoubleSide,
          uniforms: { ...uni, uMap: { value: src?.map ?? null }, uHasMap: { value: src?.map ? 1 : 0 } } });
      });
      meshes.length = 0;   // no wire overlay on the pencil look
    }
    meshes.forEach(m => {
      const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
      mats.forEach(mt => { if (mt && 'roughness' in mt) { mt.roughness = Math.max(mt.roughness ?? .6, .55); mt.metalness = Math.min(mt.metalness ?? 0, .3); } });
      if (plain || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      const w = new THREE.Mesh(m.geometry, wire); w.renderOrder = 2; m.add(w);
    });
    // normalise: largest side = size, resting on the floor (y = 0) and centred on x/z
    const b = new THREE.Box3().setFromObject(s), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    s.position.set(-c.x, -b.min.y, -c.z);
    const wrap = new THREE.Group(); wrap.add(s); wrap.scale.setScalar(size / Math.max(sz.x, sz.y, sz.z));
    wrap.position.set(...pos); wrap.rotation.y = rotY;
    return wrap;
  }, [scene, pos, size, rotY, look, plain]);
  const { actions } = useAnimations(animations, obj);
  // rigged models get our own bone animation instead of their baked clip
  useEffect(() => { if (!rig) Object.values(actions)[0]?.reset().play(); }, [actions, rig]);
  const bones = useMemo(() => {
    if (rig !== 'robot') return null;
    const find = (n: string) => { let b: THREE.Object3D | undefined; obj.traverse(o => { if (!b && o.name.startsWith(n)) b = o; }); return b; };
    const pick = ['Root_M', 'Spine1_M', 'Chest_M', 'Neck_M', 'Head_M', 'Shoulder_R', 'Elbow_R', 'Wrist_R', 'Shoulder_L', 'Elbow_L', 'ground'];
    return Object.fromEntries(pick.map(n => { const b = find(n); return [n, b ? { b, q: b.quaternion.clone(), p: b.position.clone() } : null]; }));
  }, [obj, rig]);
  const tmp = useMemo(() => new THREE.Quaternion(), []), eu = useMemo(() => new THREE.Euler(), []);
  useFrame(st => {
    if (!bones) return;
    const t = st.clock.elapsedTime;
    const turn = (n: string, x: number, y: number, z: number) => { const j = bones[n]; if (!j) return; j.b.quaternion.copy(j.q).multiply(tmp.setFromEuler(eu.set(x, y, z))); };
    const r = bones.Root_M; if (r) r.b.position.copy(r.p).setY(r.p.y + Math.sin(t * 2.4) * .06 * Math.abs(r.p.y || 1));
    turn('Spine1_M', 0, Math.sin(t * .9) * .12, Math.sin(t * 1.2) * .05);
    turn('Chest_M', Math.sin(t * 2.4) * .04, 0, 0);
    turn('Neck_M', Math.sin(t * 1.1) * .08, 0, 0);
    turn('Head_M', Math.sin(t * 1.3) * .12, Math.sin(t * .7) * .3, Math.sin(t * .9) * .1);
    // right arm waves, left arm swings
    turn('Shoulder_R', 0, 0, .9 + Math.sin(t * 1.5) * .12);
    turn('Elbow_R', 0, Math.sin(t * 5) * .45, 0);
    turn('Wrist_R', Math.sin(t * 5 + .6) * .25, 0, 0);
    turn('Shoulder_L', Math.sin(t * 1.2) * .18, 0, -.15);
    turn('Elbow_L', 0, Math.sin(t * 1.2 + 1) * .2, 0);
    const g = bones.ground; if (g) g.b.rotation.y = t * .6;
  });
  return <primitive object={obj} />;
}

/* studio extras: paint drops in the brand palette drifting around the set, like flicked off a brush */
const DROPS = ['#5377b6', '#e8a598', '#9fc3a8', '#f2c76e', '#b7a4d6', '#5377b6', '#e8a598', '#9fc3a8', '#f2c76e', '#b7a4d6', '#5377b6', '#f2c76e'];
function Paint() {
  return <>{DROPS.map((c, k) => {
    const a = k / DROPS.length * Math.PI * 2, r = 1.7 + (k % 3) * .25;
    return (
      <Float key={k} speed={1.2 + (k % 4) * .3} rotationIntensity={1.5} floatIntensity={1.4}>
        <mesh position={[Math.cos(a) * r, .5 + (k % 5) * .35, Math.sin(a) * r * .7]} scale={[.07 + (k % 3) * .03, .07 + (k % 3) * .03, .07 + (k % 3) * .03]}>
          {k % 3 === 0 ? <torusGeometry args={[1, .38, 12, 28]} /> : <sphereGeometry args={[1, 20, 16]} />}
          <meshStandardMaterial color={c} roughness={.35} />
        </mesh>
      </Float>);
  })}</>;
}

function Set({ items, zoom = 1, fx, lift = 0, lite }: { items: Item[]; zoom?: number; fx?: 'paint'; lift?: number; lite?: boolean }) {
  const g = useRef<THREE.Group>(null!), fit = useRef<THREE.Group>(null!);
  const born = useRef(0);
  const aspect = useThree(st => st.size.width / Math.max(1, st.size.height));
  // centre the whole composed set in the stage and scale it to fill the frame, whatever the pieces add up to
  useLayoutEffect(() => {
    const o = g.current, f = fit.current;
    const keep = [o.position.clone(), o.rotation.clone(), o.scale.clone()];
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); f.position.set(0, 0, 0); f.scale.set(1, 1, 1);
    items.forEach((it, i) => { const ch = f.children[i]; if (it.pin && ch) ch.position.y = it.pos[1]; });
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(f), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    // narrow stages (phones) see less width than height, so the width budget shrinks with the aspect
    const wide = 2.7 * Math.min(1, aspect / 1.15);
    const k = Math.min(wide / sz.x, 2.4 / sz.y, wide / sz.z) * zoom;
    f.scale.setScalar(k); f.position.copy(c).multiplyScalar(-k);
    // lift raises the set on screen; pinned pieces (e.g. the SALE sign) are pushed back down so they stay put
    f.position.y += lift;
    items.forEach((it, i) => { const ch = f.children[i]; if (it.pin && ch) ch.position.y = it.pos[1] - lift / k; });
    o.position.copy(keep[0] as THREE.Vector3); o.rotation.copy(keep[1] as THREE.Euler); o.scale.copy(keep[2] as THREE.Vector3);
  }, [items, zoom, lift, aspect]);
  useFrame((st, dt) => {
    born.current = Math.min(1, born.current + dt * 1.2);
    const e = 1 - Math.pow(1 - born.current, 3);
    g.current.position.y = -.1 - (1 - e) * 1.5;
    g.current.scale.setScalar(.85 + .15 * e);
    g.current.rotation.y = -.35 + (1 - e) * -.8 + Math.sin(st.clock.elapsedTime * .35) * .15 + st.pointer.x * .25;
    g.current.rotation.x = st.pointer.y * -.06;
  });
  return (
    <group ref={g}>
      <group ref={fit}>{items.map(it => <Piece key={it.src} {...it} />)}</group>
      {fx === 'paint' && <>{/* warm fill inside the room so its corner isn't murky */}
        <ambientLight intensity={.7} color="#fff4e6" /><pointLight position={[0, 1.1, 1.4]} intensity={7} distance={6} decay={1.5} color="#fff1dc" />
        <Paint />{!lite && <ContactShadows position={[0, -1.25, 0]} scale={6} blur={2.6} opacity={.35} far={3} color="#7a4a3a" />}</>}
    </group>);
}

export default function SlideModel({ items, id, zoom, fx, lift, lite }: { items: Item[]; id: number; zoom?: number; fx?: 'paint'; lift?: number; lite?: boolean }) {
  return (
    // phones: lower pixel ratio, no MSAA, no soft shadow, so the slide swaps stay smooth
    <Canvas dpr={lite ? [1, 1.25] : [1, 2]} camera={{ position: [0, 1.2, 7.2], fov: 38 }} gl={{ antialias: !lite, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
      <hemisphereLight args={['#ffffff', '#c9d4ea', 1.6]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <directionalLight position={[-4, 2, -3]} intensity={.6} color="#9db6e3" />
      <Suspense fallback={null}><Set key={id} items={items} zoom={zoom} fx={fx} lift={lift} lite={lite} /></Suspense>
    </Canvas>
  );
}

'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Environment } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';

type Ref = MutableRefObject<number>;

/** Clone + centre + scale a GLTF scene to `fit` units (inside a wrapper group). */
function fitted(scene: THREE.Object3D, fit: number, rot: [number, number, number] = [0, 0, 0]) {
  const s = scene.clone(true);
  s.rotation.set(...rot);
  s.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(s);
  s.scale.multiplyScalar(fit / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
  s.updateMatrixWorld(true);
  box.setFromObject(s);
  s.position.sub(box.getCenter(new THREE.Vector3()));
  const g = new THREE.Group(); g.add(s);
  return g;
}

/** porcelain: crackle-glaze hairlines, micro-bumped glaze, subsurface rim and a holographic sheen */
const porcelainVert = /* glsl */ `
  varying vec3 vPos, vN, vView;
  void main(){
    vec4 w = modelMatrix * vec4(position, 1.);
    vPos = position; vN = normalize(mat3(modelMatrix) * normal);
    vView = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const porcelainFrag = /* glsl */ `
  uniform float uTime, uScale;
  varying vec3 vPos, vN, vView;
  vec3 hash3(vec3 p){ p = vec3(dot(p, vec3(127.1,311.7,74.7)), dot(p, vec3(269.5,183.3,246.1)), dot(p, vec3(113.5,271.9,124.6))); return fract(sin(p) * 43758.5453); }
  // distance to the nearest Voronoi cell border = crack lines
  float crack(vec3 p){
    vec3 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){
      vec3 g = vec3(x, y, z), o = hash3(i + g); float d = length(g + o - f);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return d2 - d1;
  }
  float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
  void main(){
    vec3 p = vPos * uScale;
    // micro bumps perturb the normal so the glaze catches light unevenly
    vec3 n = normalize(vN + (vec3(hash(floor(p * 40.)), hash(floor(p * 40.) + 3.1), hash(floor(p * 40.) + 7.7)) - .5) * .025);
    vec3 l1 = normalize(vec3(.5, .8, .6)), l2 = normalize(vec3(-.7, .2, .4));
    float dif = max(dot(n, l1), 0.) * .85 + max(dot(n, l2), 0.) * .25;
    float spec = pow(max(dot(reflect(-l1, n), vView), 0.), 60.) * .9;
    float fres = pow(1. - max(dot(n, vView), 0.), 2.5);
    vec3 glaze = vec3(.955, .955, .965) * (.42 + .62 * dif);
    // fine crackle: two scales of hairline cracks, darker in the crevices
    float c = min(smoothstep(.0, .035, crack(p * 2.2)), smoothstep(.0, .05, crack(p * 5.3 + 11.)) * .5 + .5);
    glaze *= mix(.55, 1., c);
    // subsurface: light glows through thin edges
    glaze += vec3(1., .96, .93) * fres * .25;
    // holographic sheen sliding with view angle
    vec3 holo = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + fres * 1.2 + dot(n, vec3(.3, .6, .2)) + uTime * .03));
    glaze = mix(glaze, glaze * (.75 + holo * .4), fres * .7);
    gl_FragColor = vec4(glaze + spec, 1.);
    #include <colorspace_fragment>
  }
`;
const porcelain = () => new THREE.ShaderMaterial({ vertexShader: porcelainVert, fragmentShader: porcelainFrag, uniforms: { uTime: { value: 0 }, uScale: { value: 1 } } });

/** pearl: porcelain body with a holographic thin-film sheen that shifts with the viewing angle */
const pearl = () => new THREE.MeshPhysicalMaterial({
  color: '#f2f3f5', roughness: .28, metalness: 0, clearcoat: 1, clearcoatRoughness: .15,
  iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 620], sheen: 1, sheenColor: new THREE.Color('#d8ffe0'), sheenRoughness: .4,
});
const clay = () => new THREE.MeshPhysicalMaterial({ color: '#e4e0d7', roughness: .5, clearcoat: .3, clearcoatRoughness: .6, sheen: .6, sheenColor: new THREE.Color('#ffffff') });

/* ═════════════ 1. CREATION: two hands reach until a spark jumps the gap ═════════════ */
const arcFrag = /* glsl */ `
  uniform float uTime, uPower; varying vec2 vUv;
  float hash(float n){ return fract(sin(n) * 43758.5453); }
  float noise(float x){ float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
  void main(){
    float x = vUv.x, y = vUv.y - .5;
    float taper = sin(x * 3.14159);                    // pinned at both fingertips
    float a = 0.;
    for (int k = 0; k < 4; k++){                       // four flickering filaments
      float fk = float(k);
      float t = floor(uTime * 18. + fk * 7.);           // re-rolls ~18x per second: electric jitter
      float off = (noise(x * 9. + t) - .5) * .5 + (noise(x * 31. + t * 1.7) - .5) * .18;
      float d = abs(y - off * taper * .9);
      a += .0025 / (d + .002) * (k == 0 ? 1. : .45);
    }
    a *= uPower * smoothstep(0., .04, x) * smoothstep(1., .96, x);
    vec3 col = mix(vec3(.55, .75, 1.), vec3(1.), clamp(a * .4, 0., 1.));
    gl_FragColor = vec4(col * a, clamp(a, 0., 1.));
  }
`;

function Hands({ progress }: { progress: Ref }) {
  const { scene } = useGLTF('/models/hand.glb');
  const { pointer } = useThree();
  // the source hand points along -x; measure where its fingertip sits
  const { base, tip } = useMemo(() => {
    const g = fitted(scene, 2.2);
    g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.material = clay(); });
    g.updateMatrixWorld(true);
    let tip = new THREE.Vector3(Infinity, 0, 0);
    g.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const p = m.geometry.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.x < tip.x) tip = v.clone(); }
    });
    return { base: g, tip };
  }, [scene]);
  const right = useMemo(() => base.clone(true), [base]);                                          // points left
  const left = useMemo(() => { const c = base.clone(true); c.scale.x = -1; return c; }, [base]);   // mirrored: points right
  const L = useRef<THREE.Group>(null!), R = useRef<THREE.Group>(null!);
  const arcU = useMemo(() => ({ uTime: { value: 0 }, uPower: { value: 0 } }), []);
  const arc = useMemo(() => new THREE.ShaderMaterial({
    uniforms: arcU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: arcFrag,
  }), [arcU]);
  const arcMesh = useRef<THREE.Mesh>(null!);
  const light = useRef<THREE.PointLight>(null!);
  const rig = useRef<THREE.Group>(null!);

  useFrame((s, dt) => {
    const p = THREE.MathUtils.clamp(progress.current, 0, 1);
    const k = 1 - Math.pow(1 - Math.min(1, p / .6), 3);
    const gap = .12 + (1 - k) * 2.6;                     // half-distance between fingertips
    R.current.position.set(gap - tip.x, -tip.y + Math.sin(s.clock.elapsedTime * .9) * .02, 0);
    L.current.position.set(-gap + tip.x, -tip.y + Math.cos(s.clock.elapsedTime * .8) * .02, 0);
    // the closer they get, the more the air charges
    const power = THREE.MathUtils.smoothstep(k, .82, 1);
    arcU.uPower.value = THREE.MathUtils.damp(arcU.uPower.value, power, 6, dt);
    arcU.uTime.value += dt;
    arcMesh.current.scale.x = gap * 2;
    arcMesh.current.visible = arcU.uPower.value > .01;
    light.current.intensity = arcU.uPower.value * (2 + Math.random() * 1.5);
    rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, pointer.x * .25, 2, dt);
    rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, -pointer.y * .12, 2, dt);
  });

  return (
    <group ref={rig}>
      <group ref={L}><primitive object={left} /></group>
      <group ref={R}><primitive object={right} /></group>
      <mesh ref={arcMesh}><planeGeometry args={[1, .5]} /><primitive object={arc} attach="material" /></mesh>
      <pointLight ref={light} color="#bcd4ff" distance={2.5} />
    </group>
  );
}

export function CreationScene({ progress }: { progress: Ref }) {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 35 }} gl={{ alpha: true, antialias: true }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}>
      <Suspense fallback={null}>
        <Hands progress={progress} />
        <Environment preset="studio" />
      </Suspense>
      <directionalLight position={[2, 4, 5]} intensity={1.2} />
      <ambientLight intensity={.35} />
    </Canvas>
  );
}

/* ═════════════ 2. PUPPETEER: threads tied to each fingertip ═════════════ */
const SEG = 28;
type Rope = { pts: THREE.Vector3[]; prev: THREE.Vector3[]; len: number };

function makeRope(top: THREE.Vector3, len: number): Rope {
  const pts = Array.from({ length: SEG }, (_, i) => top.clone().add(new THREE.Vector3(0, -len * i / (SEG - 1), 0)));
  return { pts, prev: pts.map(p => p.clone()), len };
}

/** Verlet rope: gravity + damping, pinned at the fingertip, weighted at the end. */
function stepRope(r: Rope, top: THREE.Vector3, dt: number) {
  const g = -9.8 * dt * dt * .55, seg = r.len / (SEG - 1);
  for (let i = 1; i < SEG; i++) {
    const p = r.pts[i], q = r.prev[i];
    const vx = (p.x - q.x) * .985, vy = (p.y - q.y) * .985, vz = (p.z - q.z) * .985;
    q.copy(p);
    p.x += vx; p.y += vy + g * (i === SEG - 1 ? 3 : 1); p.z += vz;
  }
  const d = new THREE.Vector3();
  for (let it = 0; it < 16; it++) {
    r.pts[0].copy(top);
    for (let i = 0; i < SEG - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      d.subVectors(b, a);
      const len = d.length() || 1e-6, diff = (len - seg) / len;
      if (i === 0) b.addScaledVector(d, -diff);
      else { a.addScaledVector(d, diff * .5); b.addScaledVector(d, -diff * .5); }
    }
  }
  r.pts[0].copy(top);
}

const ITEMS = [
  { url: '/models/macintosh.glb', fit: .78, rot: [0, Math.PI + .5, 0] as [number, number, number], label: 'Websites', len: 2.9 },
  { url: '/models/phone.glb', fit: .78, rot: [0, -.4, 0] as [number, number, number], label: 'Apps & AI', len: 3.5 },
  { url: '/models/bag.glb', fit: .78, rot: [0, .4, 0] as [number, number, number], label: 'Commerce', len: 3.15 },
  { url: '/models/keycap.glb', fit: .78, rot: [-.5, .3, 0] as [number, number, number], label: 'Software', len: 3.8 },
];

/** A thread drawn as a real shaded tube, rebuilt from the rope points every frame. */
function Thread({ rope }: { rope: Rope }) {
  const mesh = useRef<THREE.Mesh>(null!);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(rope.pts.map(p => p.clone())), [rope]);
  useFrame(() => {
    curve.points.forEach((p, i) => p.copy(rope.pts[i]));
    const old = mesh.current.geometry;
    mesh.current.geometry = new THREE.TubeGeometry(curve, 56, .013, 6, false);
    old.dispose();
  });
  return <mesh ref={mesh}><tubeGeometry args={[curve, 56, .013, 6, false]} /><meshStandardMaterial color="#d6d6de" roughness={.35} metalness={.6} /></mesh>;
}

function Puppet({ lift }: { lift: Ref }) {
  const { pointer } = useThree();
  const handScene = useGLTF('/models/hand-rig.glb').scene;   // posed in Blender, fingertip empties Tip_1..Tip_4
  const s0 = useGLTF(ITEMS[0].url).scene, s1 = useGLTF(ITEMS[1].url).scene, s2 = useGLTF(ITEMS[2].url).scene, s3 = useGLTF(ITEMS[3].url).scene;
  const hand = useMemo(() => {
    const g = fitted(handScene, 4.6);
    const thread = new THREE.MeshStandardMaterial({ color: '#d6d6de', roughness: .35, metalness: .6 });
    // clay for the hand; the wraps modelled in Blender keep a dark thread look
    g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.material = m.name.startsWith('Wrap') ? thread : porcelain(); });
    return g;
  }, [handScene]);
  const objs = useMemo(() => [s0, s1, s2, s3].map((sc, i) => {
    const g = fitted(sc, ITEMS[i].fit, ITEMS[i].rot);
    // the bag ships with a real brand print: strip it to plain charcoal paper
    if (ITEMS[i].url.includes('bag')) g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#0f0f11', roughness: .7 }); });
    return g;
  }), [s0, s1, s2, s3]);
  // half-height of each object, so its top sits exactly on the knot
  const halfH = useMemo(() => objs.map(o => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y / 2), [objs]);

  // fingertip markers placed in Blender: exact, no guessing
  const handMats = useMemo(() => {
    const out: THREE.ShaderMaterial[] = [];
    hand.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.ShaderMaterial).isShaderMaterial) out.push(m.material as THREE.ShaderMaterial); });
    // crack density relative to the raw model size (hand-rig.glb is in centimetres)
    const size = new THREE.Box3().setFromObject(hand.children[0]).getSize(new THREE.Vector3()).length() / hand.scale.x;
    out.forEach(m => { m.uniforms.uScale.value = 6 / Math.max(size, 1e-3); });
    return out;
  }, [hand]);
  const tipNodes = useMemo(() => [1, 2, 3, 4].map(n => hand.getObjectByName(`Tip_${n}`) ?? null), [hand]);
  const ropes = useMemo(() => ITEMS.map(it => makeRope(new THREE.Vector3(0, 1, 0), it.len)), []);
  const items = useRef<(THREE.Group | null)[]>([]);
  const handRef = useRef<THREE.Group>(null!);
  const tip = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(0, 1.3, 0), []);
  const lastX = useRef(0);
  const settled = useRef(false);

  useFrame((s, delta) => {
    const dt = Math.min(delta, 1 / 30);
    handMats.forEach(m => { m.uniforms.uTime.value += dt; });
    pos.x = THREE.MathUtils.damp(pos.x, 1.1 + pointer.x * 1.4, 4, dt);
    pos.y = THREE.MathUtils.damp(pos.y, 2.75 + pointer.y * .2 + lift.current * .7, 4, dt);
    const vx = (pos.x - lastX.current) / dt; lastX.current = pos.x;
    const h = handRef.current;
    h.position.copy(pos);
    h.rotation.z = THREE.MathUtils.damp(h.rotation.z, -vx * .05, 5, dt);
    h.rotation.x = Math.sin(s.clock.elapsedTime * .8) * .04;
    h.updateMatrixWorld(true);

    ropes.forEach((r, i) => {
      const t = tipNodes[i]; if (t) t.getWorldPosition(tip); else tip.copy(h.position);
      if (!settled.current) r.pts.forEach((p, k) => { p.set(tip.x, tip.y - r.len * k / (SEG - 1), tip.z); r.prev[k].copy(p); });  // start hanging straight, untangled
      stepRope(r, tip, dt);
    });
    settled.current = true;
    ropes.forEach((r, i) => {
      const it = items.current[i]; if (!it) return;
      const end = r.pts[SEG - 1], prev = r.pts[SEG - 3];
      it.position.copy(end);
      // swing gently with the thread (clamped so objects never turn side-on), slow idle turn
      it.rotation.z = THREE.MathUtils.damp(it.rotation.z, THREE.MathUtils.clamp(Math.atan2(end.x - prev.x, prev.y - end.y), -.35, .35), 6, dt);
      it.rotation.y = Math.sin(s.clock.elapsedTime * (.4 + i * .1) + i) * .5;
    });
  });

  return (
    <>
      <group ref={handRef}><primitive object={hand} /></group>
      {ropes.map((r, i) => <Thread key={i} rope={r} />)}
      {objs.map((o, i) => (
        <group key={i} ref={el => { items.current[i] = el; }}>
          <group position={[0, -halfH[i], 0]}
            onClick={() => { window.location.href = '/services'; }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
            <primitive object={o} />
          </group>
        </group>
      ))}
    </>
  );
}

export function PuppetScene() {
  const lift = useRef(0);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrap.current!;
    const down = () => { lift.current = 1; };
    const up = () => { lift.current = 0; };
    el.addEventListener('pointerdown', down); window.addEventListener('pointerup', up);
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); };
  }, []);
  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas dpr={[1, 2]} camera={{ position: [0, .6, 10.5], fov: 38 }} gl={{ alpha: true, antialias: true }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}>
        <Suspense fallback={null}>
          <Puppet lift={lift} />
          <Environment preset="studio" />
        </Suspense>
        <directionalLight position={[3, 5, 4]} intensity={1.3} />
        <ambientLight intensity={.5} />
      </Canvas>
    </div>
  );
}

['/models/hand.glb', '/models/hand-rig.glb', '/models/macintosh.glb', '/models/phone.glb', '/models/bag.glb', '/models/keycap.glb'].forEach(u => useGLTF.preload(u));

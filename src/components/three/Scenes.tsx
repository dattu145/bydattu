'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF, Environment, Lightformer } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { clone as skClone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { sketchFrag } from './HeroBlob';

type Ref = MutableRefObject<number>;

/** Clone + centre + scale a GLTF scene to `fit` units (inside a wrapper group). */
function fitted(scene: THREE.Object3D, fit: number, rot: [number, number, number] = [0, 0, 0], keep?: (o: THREE.Object3D) => boolean) {
  const s = skClone(scene);            // skeleton-aware clone (plain clone breaks rigged meshes)
  if (keep) { const drop: THREE.Object3D[] = []; s.traverse(o => { if ((o as THREE.Mesh).isMesh && !keep(o)) drop.push(o); }); drop.forEach(o => o.removeFromParent()); }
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

// what hangs from each string: two 3D models and three service images (4:5 cards). Order = Tip_1..Tip_5.
type Item = { url?: string; img?: string; fit: number; rot: [number, number, number]; label: string; len: number };
const ITEMS: Item[] = [
  { url: '/models/macintosh.glb', fit: 1.05, rot: [0, Math.PI + .5, 0], label: 'Websites', len: 2.3 },
  { img: '/images/puppet/brand.png', fit: 1.25, rot: [0, 0, 0], label: 'Brand & Marketing', len: 3.5 },
  { url: '/models/bag.glb', fit: 1.05, rot: [0, .4, 0], label: 'Commerce', len: 4.0 },
  { img: '/images/puppet/software.png', fit: 1.25, rot: [0, 0, 0], label: 'Software & AI', len: 2.6 },
  { img: '/images/puppet/design.png', fit: 1.25, rot: [0, 0, 0], label: 'Design', len: 3.0 },
];

/** a hanging image card (4:5). Until the photo exists it shows a paper card with the service name in blue. */
function imageCard(it: Item) {
  const h = it.fit, w = h * .8, g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false });   // unlit: photos keep their true colour
  // fallback face drawn on a canvas
  const c = document.createElement('canvas'); c.width = 400; c.height = 500;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f6f4f0'; x.fillRect(0, 0, 400, 500);
  x.strokeStyle = 'rgba(83,119,182,.8)'; x.lineWidth = 3; x.strokeRect(14, 14, 372, 472);
  x.fillStyle = '#3d5f9e'; x.font = '400 42px system-ui, sans-serif'; x.textAlign = 'center';
  it.label.split(' & ').forEach((t, k, a) => x.fillText(k < a.length - 1 ? t + ' &' : t, 200, 250 + (k - (a.length - 1) / 2) * 48));
  const fb = new THREE.CanvasTexture(c); fb.colorSpace = THREE.SRGBColorSpace; mat.map = fb;
  new THREE.TextureLoader().load(it.img!, t => { t.colorSpace = THREE.SRGBColorSpace; mat.map = t; mat.needsUpdate = true; }, undefined, () => {});
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  // thin card edge so it reads as a physical print, not a floating texture
  const edge = new THREE.Mesh(new THREE.BoxGeometry(w + .03, h + .03, .02), new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: .9 }));
  edge.position.z = -.012; face.position.z = .001;
  g.add(edge, face);
  g.userData.tie = new THREE.Vector3(0, h / 2 + .015, 0);   // string meets the middle of the top edge
  return g;
}

/** the point a thread is tied to: the highest vertex of the object, preferring the most central one, so
 *  the string meets the surface with no visible gap */
function topPoint(g: THREE.Object3D) {
  g.updateMatrixWorld(true);
  const v = new THREE.Vector3(), pts: THREE.Vector3[] = [];
  g.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.visible) return;
    const pos = m.geometry.attributes.position, step = Math.max(1, Math.floor(pos.count / 4000));
    for (let i = 0; i < pos.count; i += step) pts.push(v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).clone());
  });
  const box = new THREE.Box3().setFromPoints(pts), maxY = box.max.y, eps = (box.max.y - box.min.y) * .15;
  const c = box.getCenter(new THREE.Vector3());
  // tie exactly above the centre: height = top surface found among the vertices in the upper band
  let y = -Infinity; const sz = box.getSize(new THREE.Vector3()), rr = Math.max(sz.x, sz.z) * .35;
  for (const p of pts) if (p.y > maxY - eps && Math.hypot(p.x - c.x, p.z - c.z) < rr) y = Math.max(y, p.y);
  return new THREE.Vector3(c.x, Number.isFinite(y) ? y : maxY, c.z);
}

// pencil-sketch material for the rigged hand: the construction section's graphite shader, with skinning
const sketchSkinVert = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  varying vec3 vN, vV; varying vec2 vUv;
  void main(){
    vUv = uv;
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vec4 w = modelMatrix * vec4(transformed, 1.);
    vN = normalize(mat3(modelMatrix) * objectNormal); vV = cameraPosition - w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const sketchHand = () => new THREE.ShaderMaterial({
  vertexShader: sketchSkinVert, fragmentShader: sketchFrag, side: THREE.DoubleSide,
  uniforms: { uMap: { value: null }, uHasMap: { value: 0 }, uTime: { value: 0 }, uMelt: { value: 0 }, uAssemble: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) } },
});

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

const TILT = 0;   // phone hero tilt (0 = same side view as desktop)
function Puppet({ lift, hero = false }: { lift: Ref; hero?: boolean }) {
  const { pointer } = useThree();
  const handScene = useGLTF('/models/hand-rig2.glb').scene;  // rigged in Blender: Palm + F1..F5 (two bones each), Tip_1..Tip_5
  const mac = useGLTF('/models/macintosh.glb').scene, bag = useGLTF('/models/bag.glb').scene;
  // hero: tell the page loader the scene is built and has drawn, so the loader lifts onto a finished hand
  useEffect(() => {
    if (!hero) return;
    let n = 0, id = 0; const f = () => { if (++n < 3) id = requestAnimationFrame(f); else { (window as { __heroReady?: boolean }).__heroReady = true; dispatchEvent(new Event('hero-ready')); } };
    id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
  }, [hero]);
  const hand = useMemo(() => {
    const g = fitted(handScene, 4.0);
    const thread = new THREE.MeshStandardMaterial({ color: '#d6d6de', roughness: .35, metalness: .6 });
    // pencil sketch for the hand; the thread wraps stay metal-thread
    g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = m.name.startsWith('Wrap') ? thread : sketchHand(); m.frustumCulled = false; } });
    g.updateMatrixWorld(true);
    const bp = new THREE.Vector3(), op = new THREE.Vector3();
    for (let n = 1; n <= 5; n++) {
      const b0 = g.getObjectByName(`F${n}_0`), b1 = g.getObjectByName(`F${n}_1`); if (!b0 || !b1) continue;
      const parts: THREE.Object3D[] = [];
      g.traverse(o => { if (o.name === `Tip_${n}` || o.name.startsWith(`Wrap_${n}_`)) parts.push(o); });
      parts.forEach(o => {
        o.getWorldPosition(op);
        const d1 = op.distanceTo(b1.getWorldPosition(bp)), d0 = op.distanceTo(b0.getWorldPosition(bp));
        (d1 < d0 ? b1 : b0).attach(o);
      });
    }
    return g;
  }, [handScene]);
  const objs = useMemo(() => ITEMS.map(it => {
    if (it.img) return imageCard(it);
    const g = fitted(it.url!.includes('bag') ? bag : mac, it.fit, it.rot);
    // the bag ships with a real brand print: strip it to plain charcoal paper
    if (it.url!.includes('bag')) g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#0f0f11', roughness: .7 }); });
    return g;
  }), [mac, bag]);
  // where each thread ties on: the object's own top point (offset so it sits exactly at the rope end)
  const ties = useMemo(() => objs.map(o => (o.userData.tie as THREE.Vector3 | undefined) ?? topPoint(o)), [objs]);

  const handMats = useMemo(() => {
    const out: THREE.ShaderMaterial[] = [];
    hand.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && (m.material as THREE.ShaderMaterial).isShaderMaterial) out.push(m.material as THREE.ShaderMaterial); });
    return out;
  }, [hand]);
  // finger bones and their rest pose, for a small idle curl
  const bones = useMemo(() => [1, 2, 3, 4, 5].flatMap(n => [0, 1].map(k => {
    const b = hand.getObjectByName(`F${n}_${k}`) as THREE.Bone | undefined;
    return b ? { b, rest: b.quaternion.clone(), n, k } : null;
  })).filter(Boolean) as { b: THREE.Bone; rest: THREE.Quaternion; n: number; k: number }[], [hand]);
  const qTmp = useMemo(() => new THREE.Quaternion(), []), xAxis = useMemo(() => new THREE.Vector3(1, 0, 0), []);
  const { size } = useThree();
  const tipNodes = useMemo(() => [1, 2, 3, 4, 5].map(n => hand.getObjectByName(`Tip_${n}`) ?? null), [hand]);
  const ropes = useMemo(() => ITEMS.map(it => makeRope(new THREE.Vector3(0, 1, 0), it.len)), []);
  const items = useRef<(THREE.Group | null)[]>([]);
  const handRef = useRef<THREE.Group>(null!);
  const tip = useMemo(() => new THREE.Vector3(), []);
  const pos = useMemo(() => new THREE.Vector3(0, 1.3, 0), []);
  const lastX = useRef(0);
  const settled = useRef(false);

  useFrame((s, delta) => {
    const dt = Math.min(delta, 1 / 30);
    handMats.forEach(m => { m.uniforms.uTime.value += dt; m.uniforms.uRes.value.set(size.width * s.viewport.dpr, size.height * s.viewport.dpr); });
    // fingers flex a little on their own (each on its own rhythm), and curl more while you hold to lift
    const et = s.clock.elapsedTime;
    bones.forEach(({ b, rest, n, k }) => {
      const a = Math.sin(et * 1.3 + n * 1.1 + k * .6) * (n === 5 ? .1 : .14) + lift.current * .18;
      b.quaternion.copy(rest).multiply(qTmp.setFromAxisAngle(xAxis, a));
    });
    // pointer is clamped to the canvas, so leaving the section never drags the hand off-screen
    const px = THREE.MathUtils.clamp(pointer.x, -1, 1), py = THREE.MathUtils.clamp(pointer.y, -1, 1);
    const mob = size.width < 768 || (hero && size.width / size.height < .9);   // portrait tablets frame like phones in the hero
    // phones: pull the camera back so the whole rig fits the narrow frame
    // hero: one short screen, so pull back to fit the whole rig and keep it right of the headline
    const tab = hero && mob && size.width >= 768;   // portrait tablet: the copy runs further down, so the rig sits smaller and lower
    const camZ = hero ? (tab ? 27 : mob ? 22.7 : 11)   // phone hero canvas is 1.75 screens tall (the rig scrolls up into view)
      : mob ? 9 / THREE.MathUtils.clamp((size.width / size.height) * 1.25, .5, 1) : 10.5;
    if (Math.abs(s.camera.position.z - camZ) > .01) { s.camera.position.z = camZ; s.camera.position.y = hero ? (tab ? 0 : mob ? 2.8 : .9) : mob ? 2.3 : .6; }
    const tx = (mob ? (tab ? 4.4 : hero ? -.3 : 0) : hero ? 3.1 : .8) + px * (mob ? .5 : 1.1), ty = 2.75 + py * .2 + lift.current * .7;
    // first frame: start in place, so the hand never sweeps in and tangles the strings
    if (!settled.current) { pos.set(tx, ty, pos.z); lastX.current = tx; }
    pos.x = THREE.MathUtils.damp(pos.x, tx, 4, dt);
    pos.y = THREE.MathUtils.damp(pos.y, ty, 4, dt);
    const vx = (pos.x - lastX.current) / dt; lastX.current = pos.x;
    const h = handRef.current;
    h.position.copy(pos);
    h.rotation.z = THREE.MathUtils.damp(h.rotation.z, -vx * .05, 5, dt);
    h.rotation.x = Math.sin(s.clock.elapsedTime * .8) * .04 + (hero && mob && !tab ? TILT : 0);   // phone hero: tip the hand up so the fingers read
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
          <group position={[-ties[i].x, -ties[i].y, -ties[i].z]}
            onClick={() => { window.location.href = '/services'; }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')} onPointerOut={() => (document.body.style.cursor = '')}>
            <primitive object={o} />
          </group>
        </group>
      ))}
    </>
  );
}

export function PuppetScene({ hero = false }: { hero?: boolean }) {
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
      <Canvas dpr={[1, 2]} phoneDpr={hero ? 2 : 1.6} camera={{ position: [0, .6, 10.5], fov: 38 }} gl={{ alpha: true, antialias: true }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}>
        <Suspense fallback={null}><Puppet lift={lift} hero={hero} /></Suspense>
        {/* studio-style reflections built on the spot from a few light panels: the old preset downloaded an HDR
            from a CDN on arrival, and the whole puppet waited on it */}
        <Environment resolution={64}>
          <Lightformer form="rect" intensity={2.2} position={[0, 4, 2]} scale={[8, 2, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 3, 1]} />
          <Lightformer form="rect" intensity={1} position={[5, 1, -1]} rotation-y={-Math.PI / 2} scale={[6, 3, 1]} color="#dfe7f5" />
        </Environment>
        <directionalLight position={[3, 5, 4]} intensity={1.3} />
        <ambientLight intensity={.5} />
      </Canvas>
    </div>
  );
}

// only what the home puppet uses; the page loader has usually fetched these already
['/models/hand-rig2.glb', '/models/macintosh.glb', '/models/bag.glb'].forEach(u => useGLTF.preload(u));

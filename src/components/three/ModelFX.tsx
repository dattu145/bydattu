'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF, PresentationControls } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

type Ref = React.MutableRefObject<number>;

/** Clone a GLTF scene, centre it and scale it to `fit` units. */
function useFitted(url: string, fit: number, rotation: [number, number, number]) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const s = scene.clone(true);
    s.rotation.set(...rotation);
    s.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(s);
    s.scale.multiplyScalar(fit / Math.max(...box.getSize(new THREE.Vector3()).toArray()));
    s.updateMatrixWorld(true);
    box.setFromObject(s);
    s.position.sub(box.getCenter(new THREE.Vector3()));
    s.updateMatrixWorld(true);
    return s;
  }, [scene, fit, rotation]);
}

/* ─────────────── 1. DITHER: 1-bit Macintosh rendering ─────────────── */
const ditherVert = /* glsl */ `
  varying vec3 vN; varying vec2 vUv;
  void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }
`;
const ditherFrag = /* glsl */ `
  uniform sampler2D uMap; uniform float uHasMap, uPixel, uTime;
  uniform vec3 uLight, uInk, uPaper;
  varying vec3 vN; varying vec2 vUv;
  float bayer(vec2 p){                       // 4x4 ordered dither matrix
    int x = int(mod(p.x, 4.)), y = int(mod(p.y, 4.));
    int i = x + y * 4;
    float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
    return (m[i] + .5) / 16.;
  }
  void main(){
    vec3 n = normalize(gl_FrontFacing ? vN : -vN);
    float lum = .18 + .82 * max(dot(n, normalize(uLight)), 0.);
    if (uHasMap > .5) lum *= .55 + .6 * dot(texture2D(uMap, vUv).rgb, vec3(.299, .587, .114));
    // coarse "pixels" that resolve as you scroll
    vec2 cell = floor(gl_FragCoord.xy / uPixel);
    float on = step(bayer(cell), lum);
    gl_FragColor = vec4(mix(uInk, uPaper, on), 1.);
    #include <colorspace_fragment>
  }
`;

function DitherModel({ url, progress, fit, rotation }: { url: string; progress?: Ref; fit: number; rotation: [number, number, number] }) {
  const obj = useFitted(url, fit, rotation);
  const { pointer } = useThree();
  const u = useMemo(() => ({
    uMap: { value: null as THREE.Texture | null }, uHasMap: { value: 0 }, uPixel: { value: 3 }, uTime: { value: 0 },
    uLight: { value: new THREE.Vector3(.5, .8, .6) }, uInk: { value: new THREE.Color('#1f3160') }, uPaper: { value: new THREE.Color('#f3f1ec') },
  }), []);
  useMemo(() => {
    obj.traverse(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const map = (m.material as THREE.MeshStandardMaterial).map ?? null;
      m.material = new THREE.ShaderMaterial({ vertexShader: ditherVert, fragmentShader: ditherFrag, side: THREE.DoubleSide,
        uniforms: { ...u, uMap: { value: map }, uHasMap: { value: map ? 1 : 0 } } });
    });
  }, [obj, u]);
  useFrame((_, dt) => {
    u.uTime.value += dt;
    // cursor is the light source
    u.uLight.value.lerp(new THREE.Vector3(pointer.x * 1.5, pointer.y * 1.2 + .4, .8), .08);
    const target = progress ? THREE.MathUtils.lerp(26, 3, Math.min(1, progress.current)) : 3;
    u.uPixel.value = THREE.MathUtils.damp(u.uPixel.value, target, 6, dt);
  });
  return <primitive object={obj} />;
}

/* ─────────────── 2. POINTS: hand as a living particle cloud ─────────────── */
const pointsVert = /* glsl */ `
  uniform float uAssemble, uTime, uSize;
  uniform vec3 uMouse;
  attribute vec3 aScatter; attribute float aRand;
  varying float vA;
  void main(){
    float k = smoothstep(aRand * .5, aRand * .5 + .5, uAssemble);
    vec3 p = mix(aScatter, position, k);
    p += .015 * vec3(sin(uTime * 1.3 + aRand * 40.), cos(uTime + aRand * 30.), 0.);
    // cursor blows particles away, they spring back
    vec3 d = p - uMouse; float r = length(d);
    p += normalize(d + 1e-4) * .35 * exp(-r * r * 18.);
    vec4 mv = modelViewMatrix * vec4(p, 1.);
    gl_PointSize = uSize * (1. + aRand) / -mv.z;
    vA = .35 + .65 * k;
    gl_Position = projectionMatrix * mv;
  }
`;
const pointsFrag = /* glsl */ `
  uniform vec3 uInk; varying float vA;
  void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(uInk, vA * smoothstep(.5, .2, d)); }
`;

function PointsModel({ url, progress, fit, rotation, count = 26000 }: { url: string; progress?: Ref; fit: number; rotation: [number, number, number]; count?: number }) {
  const obj = useFitted(url, fit, rotation);
  const pts = useRef<THREE.Points>(null!);
  const { pointer, camera } = useThree();
  const geo = useMemo(() => {
    obj.updateMatrixWorld(true);
    const meshes: THREE.Mesh[] = [];
    obj.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
    const pos = new Float32Array(count * 3), sc = new Float32Array(count * 3), rnd = new Float32Array(count);
    const v = new THREE.Vector3();
    const per = Math.ceil(count / meshes.length);
    let i = 0;
    for (const m of meshes) {
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      const sampler = new MeshSurfaceSampler(new THREE.Mesh(g)).build();
      for (let k = 0; k < per && i < count; k++, i++) {
        sampler.sample(v); pos.set([v.x, v.y, v.z], i * 3);
        const a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1), R = .9 + Math.random() * .9;
        sc.set([R * Math.sin(b) * Math.cos(a), R * Math.cos(b), R * Math.sin(b) * Math.sin(a)], i * 3);
        rnd[i] = Math.random();
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aScatter', new THREE.BufferAttribute(sc, 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
    return geo;
  }, [obj, count]);
  const u = useMemo(() => ({
    uAssemble: { value: 0 }, uTime: { value: 0 }, uSize: { value: 9 },
    uMouse: { value: new THREE.Vector3(99, 99, 99) }, uInk: { value: new THREE.Color('#1f3160') },
  }), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: pointsVert, fragmentShader: pointsFrag, uniforms: u, transparent: true, depthWrite: false }), [u]);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const auto = useRef(0);
  useFrame((_, dt) => {
    u.uTime.value += dt;
    auto.current = Math.min(1, auto.current + dt * .3);
    u.uAssemble.value = THREE.MathUtils.damp(u.uAssemble.value, progress ? Math.min(1, progress.current) : auto.current, 4, dt);
    ray.setFromCamera(pointer, camera);
    if (ray.ray.intersectPlane(plane, hit)) u.uMouse.value.copy(pts.current.worldToLocal(hit.clone()));
  });
  return <points ref={pts} geometry={geo} material={mat} />;
}

/* ─────────────── shared stage ─────────────── */
export type FXProps = {
  url: string;
  effect: 'dither' | 'points';
  progress?: Ref;
  fit?: number;
  rotation?: [number, number, number];
  camZ?: number;
};

export default function ModelFX({ url, effect, progress, fit = 2.4, rotation = [0, 0, 0], camZ = 4.6 }: FXProps) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => { fetch(url, { method: 'HEAD' }).then(r => setOk(r.ok)).catch(() => setOk(false)); }, [url]);
  if (!ok) return null;
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, camZ], fov: 35 }} gl={{ alpha: true, antialias: true }}
      style={{ position: 'absolute', inset: 0 }}>
      <Suspense fallback={null}>
        {/* drag to turn the object, it springs back when released */}
        <PresentationControls global={false} cursor snap speed={1.4} polar={[-.3, .3]} azimuth={[-1, 1]}>
          {effect === 'dither'
            ? <DitherModel url={url} progress={progress} fit={fit} rotation={rotation} />
            : <PointsModel url={url} progress={progress} fit={fit} rotation={rotation} />}
        </PresentationControls>
      </Suspense>
    </Canvas>
  );
}

'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useWebGL } from './webgl';
import { sketchVert, sketchFrag } from './HeroBlob';

/** Any .glb drawn in the home page's pencil-sketch shader (graphite hatching on paper).
 *  It draws itself in with the same mist-clearing reveal, floats, leans toward the cursor
 *  and turns a little as the page scrolls. */
export type SketchModelProps = {
  url: string;
  /** largest dimension of the model, in world units (camera frames ~4.4 units of height) */
  fit?: number;
  /** base orientation */
  rotation?: [number, number, number];
  /** idle turn speed, radians per second (0 = still) */
  spin?: number;
  /** how far it leans toward the cursor */
  tilt?: number;
  /** how much page scroll turns it */
  scrollTurn?: number;
  /** keep only meshes whose name matches (drops ground planes, extra copies) */
  keep?: string;
  /** mesh (name regex) whose lowest point is the "tip"; its on-canvas pixel position is reported every frame */
  tipMesh?: string;
  /** called every frame with the tip position as 0..1 fractions of the canvas */
  onTip?: (u: number, v: number) => void;
  /** no floating bob (for models that must hold a precise position, e.g. a pen on paper) */
  still?: boolean;
  /** paint a 2D canvas onto the model's front face (thin axis), e.g. a phone screen; redrawn ~12fps */
  screen?: { draw: (g: CanvasRenderingContext2D, w: number, h: number, t: number) => void; side?: 1 | -1; inset?: [number, number]; turn?: 1 | -1; shift?: [number, number] };
};

function Model({ url, fit = 3, rotation = [0, 0, 0], spin = 0, tilt = .35, scrollTurn = .6, keep, tipMesh, onTip, still, screen }: SketchModelProps) {
  const { scene } = useGLTF(url);
  const { size, viewport, camera } = useThree();
  const tv = useMemo(() => new THREE.Vector3(), []);
  const shared = useMemo(() => ({ uTime: { value: 0 }, uMelt: { value: 1 }, uAssemble: { value: 0 }, uRes: { value: new THREE.Vector2() } }), []);
  // the tip travels with the model it was measured on, so both come out of the same memo run
  const { obj, tip, face } = useMemo(() => {
    const s = scene.clone(true);
    if (keep) {
      const re = new RegExp(keep), drop: THREE.Object3D[] = [];
      s.traverse(o => { if ((o as THREE.Mesh).isMesh && !re.test(o.name)) drop.push(o); });
      drop.forEach(o => o.removeFromParent());
    }
    s.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      m.material = new THREE.ShaderMaterial({
        vertexShader: sketchVert, fragmentShader: sketchFrag, side: THREE.DoubleSide,
        uniforms: { ...shared, uMap: { value: src.map ?? null }, uHasMap: { value: src.map ? 1 : 0 } },
      });
    });
    const b = new THREE.Box3().setFromObject(s), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    s.position.sub(c);
    const inner = new THREE.Group(); inner.add(s); inner.scale.setScalar(fit / Math.max(sz.x, sz.y, sz.z));
    inner.rotation.set(...rotation);
    const outer = new THREE.Group(); outer.add(inner);
    let face: { cv: HTMLCanvasElement; tex: THREE.CanvasTexture } | null = null;
    if (screen) {
      // a plane on the first mesh's face perpendicular to its thinnest axis (measured in the mesh's own space)
      let host: THREE.Mesh | null = null; s.traverse(o => { if (!host && (o as THREE.Mesh).isMesh) host = o as THREE.Mesh; });
      if (host) {
        const hm = host as THREE.Mesh; hm.geometry.computeBoundingBox();
        const hb = hm.geometry.boundingBox!, hc = hb.getCenter(new THREE.Vector3()), hs = hb.getSize(new THREE.Vector3());
        const thin = hs.x <= hs.y && hs.x <= hs.z ? 'x' : hs.y <= hs.z ? 'y' : 'z';
        const [iw, ih] = screen.inset ?? [.84, .8], side = screen.side ?? 1;
        const dims = thin === 'z' ? [hs.x, hs.y] : thin === 'x' ? [hs.z, hs.y] : [hs.x, hs.z];
        // keep the drawing upright: a landscape-stored face (e.g. a phone) gets a portrait canvas rotated onto it
        const land = dims[0] * iw > dims[1] * ih, a = dims[0] * iw, bb = dims[1] * ih;
        const cv = document.createElement('canvas'); cv.width = 320; cv.height = Math.round(320 * (land ? a / bb : bb / a));
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        if (land) { tex.center.set(.5, .5); tex.rotation = (screen.turn ?? 1) * Math.PI / 2; }
        const p = new THREE.Mesh(new THREE.PlaneGeometry(dims[0] * iw, dims[1] * ih), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true }));
        p.position.copy(hc); p.position[thin] += side * (hs[thin] / 2 + hs[thin] * .012);
        // nudge along the face (fractions of its width/height), for screens that aren't centred on the body
        const [sx, sy] = screen.shift ?? [0, 0], ax = thin === 'x' ? 'z' : 'x', ay = thin === 'y' ? 'z' : 'y';
        p.position[ax] += sx * dims[0]; p.position[ay] += sy * dims[1];
        if (thin === 'x') p.rotation.y = side * Math.PI / 2; else if (thin === 'y') p.rotation.x = -side * Math.PI / 2; else if (side < 0) p.rotation.y = Math.PI;
        p.raycast = () => null; hm.add(p); face = { cv, tex };
      }
    }
    let tip: { mesh: THREE.Object3D; local: THREE.Vector3 } | null = null;
    if (tipMesh) {
      // the tip is the end of the model's long axis on the side where the tip mesh (e.g. the nib) sits
      const re = new RegExp(tipMesh); let nib: THREE.Object3D | null = null;
      s.traverse(o => { if (!nib && (o as THREE.Mesh).isMesh && re.test(o.name)) nib = o; });
      if (nib) {
        s.position.add(c); s.updateMatrixWorld(true);                 // measure in the model's original frame
        const N = new THREE.Box3().setFromObject(nib).getCenter(new THREE.Vector3());
        s.position.sub(c); s.updateMatrixWorld(true);
        const axis = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z';
        const p = N.clone(); p[axis] = N[axis] < c[axis] ? b.min[axis] : b.max[axis];
        tip = { mesh: inner, local: p.sub(c) };
      }
    }
    return { obj: outer, tip, face };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, shared, fit, rotation.join(), keep, tipMesh, !!screen]);
  const lastDraw = useRef(-1);

  // cursor is read from the whole window so text layered above the canvas doesn't block it
  const ptr = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const mv = (e: PointerEvent) => { ptr.current.x = e.clientX / innerWidth * 2 - 1; ptr.current.y = -(e.clientY / innerHeight * 2 - 1); };
    addEventListener('pointermove', mv, { passive: true });
    return () => removeEventListener('pointermove', mv);
  }, []);
  const turn = useRef(0), born = useRef(-1);
  useFrame((st, dt) => {
    const t = st.clock.elapsedTime;
    if (born.current < 0) born.current = t;
    shared.uTime.value = t;
    shared.uRes.value.set(size.width * viewport.dpr, size.height * viewport.dpr);
    // draw in over ~1.6s
    shared.uMelt.value = Math.max(0, 1 - (t - born.current) / 1.6);
    turn.current += spin * dt;
    const sc = typeof window !== 'undefined' ? window.scrollY / innerHeight : 0;
    const ry = turn.current + ptr.current.x * tilt + sc * scrollTurn, rx = -ptr.current.y * tilt * .5;
    obj.rotation.y = THREE.MathUtils.damp(obj.rotation.y, ry, 4, dt);
    obj.rotation.x = THREE.MathUtils.damp(obj.rotation.x, rx, 4, dt);
    obj.position.y = still ? 0 : Math.sin(t * .8) * .06;
    if (face && screen && t - lastDraw.current > 1 / 12) { lastDraw.current = t; screen.draw(face.cv.getContext('2d')!, face.cv.width, face.cv.height, t); face.tex.needsUpdate = true; }
    if (tip && onTip) {
      obj.updateMatrixWorld();
      tv.copy(tip.local).applyMatrix4(tip.mesh.matrixWorld).project(camera);
      onTip(tv.x * .5 + .5, -tv.y * .5 + .5);
    }
  });
  return <primitive object={obj} />;
}

export default function SketchModel(props: SketchModelProps) {
  const ok = useWebGL();
  if (!ok) return null;
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 8], fov: 30 }} gl={{ antialias: true, alpha: true }}>
      <Suspense fallback={null}><Model {...props} /></Suspense>
    </Canvas>
  );
}

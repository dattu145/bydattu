'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF, Environment } from '@react-three/drei';
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { makeUniforms, prepareConstruct } from './construct';
import { theme } from '@/lib/theme';

export type StageProps = {
  url: string;
  /** 0..1 build progress, usually tied to scroll. Omit to auto-build once in view. */
  progress?: React.MutableRefObject<number>;
  xray?: number;          // radius of the cursor x-ray window (0 = off)
  spin?: number;          // idle rotation speed
  tilt?: boolean;         // follow the cursor
  fit?: number;
  rotation?: [number, number, number];
  camZ?: number;
};

function Model({ url, progress, xray = 0, spin = 0, tilt = true, fit = 2.2, rotation = [0, 0, 0] }: StageProps) {
  const { scene } = useGLTF(url);
  const pivot = useRef<THREE.Group>(null!);
  const { camera, pointer } = useThree();
  const u = useMemo(() => makeUniforms(), []);
  const obj = useMemo(() => {
    const s = scene.clone(true);
    s.rotation.set(...rotation);
    prepareConstruct(s, u, fit);
    // dense scans (100k+ tris) turn to static as wireframe: thin the lines out by density
    let tris = 0; s.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) tris += m.geometry.attributes.position.count / 3; });
    u.uWire.value = THREE.MathUtils.clamp(20000 / tris, .12, 1);
    return s;
  }, [scene, u, fit, rotation]);

  const ray = useMemo(() => new THREE.Raycaster(), []);
  const plane = useMemo(() => new THREE.Plane(), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const auto = useRef(0);

  useFrame((s, dt) => {
    const p = pivot.current;
    u.uTime.value += dt;
    u.uTheme.value = 1; // single stone palette: dark marble, ink lines
    auto.current = Math.min(1, auto.current + dt * .25);
    const target = progress ? progress.current : auto.current;
    u.uProgress.value = THREE.MathUtils.damp(u.uProgress.value, target, 5, dt);
    u.uRadius.value = THREE.MathUtils.damp(u.uRadius.value, xray, 4, dt);

    p.rotation.y += spin * dt;
    if (tilt) {
      p.rotation.x = THREE.MathUtils.damp(p.rotation.x, -pointer.y * .25, 3, dt);
      p.position.x = THREE.MathUtils.damp(p.position.x, pointer.x * .1, 3, dt);
      if (!spin) p.rotation.y = THREE.MathUtils.damp(p.rotation.y, pointer.x * .5, 3, dt);
    }
    p.updateMatrixWorld();
    u.uRootWorld.value.copy(p.matrixWorld);

    // cursor → pivot-space point for the x-ray window
    ray.setFromCamera(pointer, camera);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(hit).negate(), p.getWorldPosition(new THREE.Vector3()));
    if (ray.ray.intersectPlane(plane, hit)) u.uMouse.value.copy(p.worldToLocal(hit));
  });

  return <group ref={pivot}><primitive object={obj} /></group>;
}

class Missing extends Component<{ url: string; children: ReactNode }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="absolute inset-0 grid place-items-center p-6">
        <div className="ticks border hairline px-5 py-4 mono text-[11px] uppercase tracking-widest opacity-70 text-center">
          model pending<br /><span className="signal serif">public{this.props.url}</span>
        </div>
      </div>
    );
  }
}

/** Checks the file exists before mounting WebGL, so a missing model never crashes the page. */
export default function ModelStage(props: StageProps) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => { fetch(props.url, { method: 'HEAD' }).then(r => setOk(r.ok)).catch(() => setOk(false)); }, [props.url]);
  if (ok === false) return <Missing url={props.url}><Throw /></Missing>;
  if (!ok) return null;
  return (
    <Missing url={props.url}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, props.camZ ?? 4.2], fov: 35 }} gl={{ alpha: true, antialias: true }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined} style={{ position: 'absolute', inset: 0 }}>
        <Suspense fallback={null}><Model {...props} /></Suspense>
        <Environment preset="studio" />
      </Canvas>
    </Missing>
  );
}

function Throw(): null { throw new Error('missing'); }

'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

const COUNT = 12000;

/** Particle simulation: springs back to a breathing sphere, flows, and scatters away from the cursor. */
function Particles() {
  const pts = useRef<THREE.Points>(null!);
  const { pointer, viewport } = useThree();
  const { home, pos, vel, colors } = useMemo(() => {
    const home = new Float32Array(COUNT * 3), pos = new Float32Array(COUNT * 3), vel = new Float32Array(COUNT * 3);
    const colors = new Float32Array(COUNT * 3);
    const a = new THREE.Color('#5377b6'), b = new THREE.Color('#1f3160');
    for (let i = 0; i < COUNT; i++) {
      const y = 1 - (i / (COUNT - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      const R = 1.6 + (Math.random() - .5) * .08;
      home.set([Math.cos(th) * r * R, y * R, Math.sin(th) * r * R], i * 3);
      pos.set([(Math.random() - .5) * 10, (Math.random() - .5) * 10, (Math.random() - .5) * 10], i * 3);
      const c = a.clone().lerp(b, (y + 1) / 2);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    return { home, pos, vel, colors };
  }, []);
  const m = useMemo(() => new THREE.Vector3(), []);

  useFrame((s, delta) => {
    const t = s.clock.elapsedTime, dt = Math.min(delta, 1 / 30);
    m.set(pointer.x * viewport.width / 2, pointer.y * viewport.height / 2, 0);
    const cy = Math.cos(t * .15), sy = Math.sin(t * .15);
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3, hx0 = home[k], hz0 = home[k + 2];
      const hx = hx0 * cy - hz0 * sy, hz = hx0 * sy + hz0 * cy;
      const hy = home[k + 1] * (1 + Math.sin(t * 1.2 + hx0 * 2) * .04);
      let ax = (hx - pos[k]) * 4, ay = (hy - pos[k + 1]) * 4, az = (hz - pos[k + 2]) * 4;
      const dx = pos[k] - m.x, dy = pos[k + 1] - m.y, d2 = dx * dx + dy * dy + .02;
      if (d2 < 1.2) { const f = 3.5 / d2; ax += dx * f; ay += dy * f; az += (pos[k + 2] > 0 ? 1 : -1) * f * .5; }
      ax += Math.sin(pos[k + 1] * 3 + t) * .6; ay += Math.cos(pos[k + 2] * 3 + t) * .6;
      vel[k] = (vel[k] + ax * dt) * .92; vel[k + 1] = (vel[k + 1] + ay * dt) * .92; vel[k + 2] = (vel[k + 2] + az * dt) * .92;
      pos[k] += vel[k] * dt * 4; pos[k + 1] += vel[k + 1] * dt * 4; pos[k + 2] += vel[k + 2] * dt * 4;
    }
    (pts.current.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  });

  return (
    <points ref={pts}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.018} vertexColors transparent opacity={.9} depthWrite={false} blending={THREE.NormalBlending} />
    </points>
  );
}

export default function ParticleField() {
  return (
    <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5], fov: 45 }}>
      <Particles />
    </Canvas>
  );
}

'use client';
import { useMemo } from 'react';
import * as THREE from 'three';

/* Optional ground for the Work-page cabinet: a blue wireframe terrain, flat where the cabinet stands and
   rolling gently further out, fading into the paper at its edges. Self-contained: to remove it, drop the
   `floor` prop from <Cabinet> (WorkHero.tsx). */

const height = (x: number, z: number) => {
  const r = Math.hypot(x, z), k = THREE.MathUtils.smoothstep(r, 1.6, 4.5);
  return k * (Math.sin(x * .7 + .6) * .35 + Math.cos(z * .55 - .4) * .3 + Math.sin((x + z) * .35) * .2);
};

export default function Floor({ y = 0, size = 16, lines = 44, steps = 120 }: { y?: number; size?: number; lines?: number; steps?: number }) {
  const geo = useMemo(() => {
    const pts: number[] = [], h = size / 2;
    for (let a = 0; a <= lines; a++) {
      const u = -h + (a / lines) * size;
      for (let s = 0; s < steps; s++) {
        const v0 = -h + (s / steps) * size, v1 = -h + ((s + 1) / steps) * size;
        pts.push(u, height(u, v0), v0, u, height(u, v1), v1);   // line along z
        pts.push(v0, height(v0, u), u, v1, height(v1, u), u);   // line along x
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return g;
  }, [size, lines, steps]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uR: { value: size * .3 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float uR; varying vec3 vP; void main(){ float r = length(vP.xz); float a = (1. - smoothstep(uR*.35, uR, r)) * .55; gl_FragColor = vec4(.325,.467,.714, a); }',
  }), [size]);
  return <lineSegments geometry={geo} material={mat} position={[0, y, 0]} raycast={() => null} />;
}

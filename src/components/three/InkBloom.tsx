'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useWebGL } from './webgl';

/** Caustics: a slow web of light lines, like sun through water on paper, in pale blue. The cursor bends
 *  the pattern like a lens and brightens it nearby. Always moving, so it is visible even without hover. */
const frag = /* glsl */ `
  uniform float uTime; uniform vec2 uRes, uMouse;
  varying vec2 vUv;
  void main(){
    vec2 asp = vec2(uRes.x / uRes.y, 1.);
    vec2 uv = vUv * asp;
    vec2 m = (uMouse * .5 + .5) * asp;
    // the cursor gently pulls the pattern toward it, like a lens over the light
    vec2 dm = uv - m; uv -= dm * .18 * exp(-dot(dm, dm) * 6.);
    // sunlight through water onto paper: a slow, always-moving web of caustic light lines
    float time = uTime * .35 + 23.;
    vec2 p = mod(uv * 6.28318 * .8, 6.28318) - 250.;
    vec2 i = p; float c = 1., inten = .005;
    for (int n = 0; n < 5; n++) {
      float t = time * (1. - 3.5 / float(n + 1));
      i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
      c += 1. / length(vec2(p.x / (sin(i.x + t) / inten), p.y / (cos(i.y + t) / inten)));
    }
    c /= 5.; c = 1.17 - pow(c, 1.4);
    float web = clamp(pow(abs(c), 8.), 0., 1.);
    float halo = exp(-dot(dm, dm) * 5.);
    float a = clamp(web * (.28 + halo * .3), 0., .5);
    a *= smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x) * smoothstep(0., .15, vUv.y) * smoothstep(1., .85, vUv.y);
    vec3 col = mix(vec3(.55, .66, .86), vec3(.325, .467, .714), halo);
    gl_FragColor = vec4(col * a, a);
  }
`;
function Ink() {
  const { size, pointer } = useThree();
  const u = useMemo(() => ({ uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(9, 9) } }), []);
  useFrame((_, dt) => {
    u.uTime.value += dt; u.uRes.value.set(size.width, size.height);
    u.uMouse.value.lerp(pointer, 1 - Math.exp(-5 * dt));
  });
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial transparent premultipliedAlpha depthWrite={false} uniforms={u} fragmentShader={frag}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }" />
    </mesh>
  );
}
export default function InkBloom() {
  const ok = useWebGL();
  if (!ok) return null;
  return (
    <Canvas dpr={[1, 1.25]} gl={{ alpha: true, antialias: false }} eventSource={typeof document !== 'undefined' ? document.body : undefined} eventPrefix="client">
      <Ink />
    </Canvas>
  );
}

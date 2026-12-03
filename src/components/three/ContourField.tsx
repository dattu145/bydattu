'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useWebGL } from './webgl';

/** Topographic ink: slowly drifting contour lines in the site blue, drawn like a pen map on the paper.
 *  The cursor raises a soft hill, so the lines bunch up and bend around it. Transparent background. */
const frag = /* glsl */ `
  uniform float uTime; uniform vec2 uRes, uMouse;
  varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * n(p); p = p * 2.02 + 3.1; a *= .5; } return v; }
  void main(){
    vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
    float t = uTime * .04;
    float e = fbm(p * 1.6 + vec2(t, -t * .7)) + .35 * fbm(p * 3.2 - t);
    vec2 m = uMouse * .5 * vec2(uRes.x / uRes.y, 1.);
    e += .35 * exp(-dot(p - m, p - m) * 7.);                        // the cursor's hill
    float k = e * 14.;
    // thin anti-aliased isolines: distance to the nearest integer level, in pixels
    float w = max(fwidth(k), 1e-4);
    float line = 1. - clamp(abs(fract(k - .5) - .5) / w, 0., 1.);
    float k5 = k / 5.; float w5 = max(fwidth(k5), 1e-4);
    float major = 1. - clamp(abs(fract(k5 - .5) - .5) / (w5 * 1.6), 0., 1.);
    float a = max(line * .12, major * .26);
    // fade on every side so it melts into the page
    a *= smoothstep(.0, .3, vUv.y) * smoothstep(1., .7, vUv.y) * smoothstep(.0, .2, vUv.x) * smoothstep(1., .8, vUv.x);
    vec3 c = vec3(.325, .467, .714);
    gl_FragColor = vec4(c * a, a);                                     // premultiplied for the transparent canvas
  }
`;
function Field() {
  const { size, pointer } = useThree();
  const u = useMemo(() => ({ uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2() } }), []);
  useFrame((_, dt) => {
    u.uTime.value += dt; u.uRes.value.set(size.width, size.height);
    u.uMouse.value.lerp(pointer, 1 - Math.exp(-3 * dt));
  });
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial transparent premultipliedAlpha depthWrite={false} uniforms={u} fragmentShader={frag}
        vertexShader="varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }" />
    </mesh>
  );
}
export default function ContourField() {
  const ok = useWebGL();
  if (!ok) return null;
  return (
    <Canvas dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} eventSource={typeof document !== 'undefined' ? document.body : undefined} eventPrefix="client">
      <Field />
    </Canvas>
  );
}

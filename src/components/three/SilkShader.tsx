'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Dark-panel shaders.
 * ribbons — spectral light ribbons that bend toward the cursor
 * aurora  — slow iridescent aurora fields with an acid-lime core under the cursor
 */
const frag = /* glsl */ `
  uniform float uTime, uMode, uHue; uniform vec2 uRes, uMouse;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
  vec3 spectral(float t){ return .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + t + uHue)); }

  void main(){
    vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
    vec2 m = uMouse * .5 * vec2(uRes.x / uRes.y, 1.);
    vec3 col = vec3(.035, .035, .04);
    if (uMode < .5) {
      for (int i = 0; i < 7; i++){
        float fi = float(i);
        float y = sin(p.x * (1.1 + fi * .22) + uTime * (.22 + fi * .045) + fi * 1.7) * (.17 + fi * .02)
                + (fi - 3.) * .065 + (m.y - p.y) * .25 * exp(-pow(p.x - m.x, 2.) * 3.);
        float d = abs(p.y - y);
        vec3 c = spectral(fi * .13 + uTime * .03 + p.x * .15);
        col += c * (.003 / (d + .0035)) * .32;
      }
    } else {
      float t = uTime * .05;
      vec2 q = vec2(fbm(p * 1.3 + t), fbm(p * 1.3 - t + 4.));
      float f = fbm(p * 1.6 + q * 2.2);
      col += spectral(f * 1.3 + t * 2.) * smoothstep(.45, .95, f) * .32;
      col += spectral(.6 + t) * exp(-dot(p - m, p - m) * 5.) * .2;
    }
    col *= 1. - .3 * length(vUv - .5);
    col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 255.;
    gl_FragColor = vec4(col, 1.);
  }
`;

function Quad({ mode, hue }: { mode: number; hue: number }) {
  const { size, pointer } = useThree();
  const u = useMemo(() => ({ uTime: { value: 0 }, uMode: { value: mode }, uHue: { value: hue }, uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2() } }), [mode, hue]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: u, fragmentShader: frag,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  }), [u]);
  useFrame((_, dt) => { u.uTime.value += dt; u.uRes.value.set(size.width, size.height); u.uMouse.value.lerp(pointer, .05); });
  return <mesh frustumCulled={false}><planeGeometry args={[2, 2]} /><primitive object={mat} attach="material" /></mesh>;
}

export default function SilkShader({ mode = 'ribbons', hue = 0 }: { mode?: 'ribbons' | 'aurora'; hue?: number }) {
  return (
    <Canvas dpr={[1, 1.5]} gl={{ antialias: false }} style={{ position: 'absolute', inset: 0 }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}>
      <Quad mode={mode === 'aurora' ? 1 : 0} hue={hue} />
    </Canvas>
  );
}

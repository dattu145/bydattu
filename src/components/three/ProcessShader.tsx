'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo } from 'react';
import * as THREE from 'three';
import { INK_THEME } from './theme';

/**
 * One raymarched object that evolves through the four process stages:
 * 0 Pixel  — rough noisy blob, rendered as a 1-bit dot screen
 * 1 Shape  — gyroid wire lattice, glowing lines
 * 2 Detail — smooth matte clay form
 * 3 Ship   — polished chrome product with studio reflections
 */
const frag = /* glsl */ `
  uniform float uTime, uStage;
  uniform vec2 uRes, uMouse;
  varying vec2 vUv;

  float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
    return mix(mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x), mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x), mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z); }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float sdRoundBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }

  // stage weights
  float w(float k){ return clamp(1. - abs(uStage - k), 0., 1.); }

  float map(vec3 p){
    p.xz *= rot(uTime * .1 + uMouse.x * .25);   // slow idle turn; the cursor only nudges it (scrolling shifts the pointer too)
    p.yz *= rot(-uMouse.y * .12 + .25);
    float sph = length(p) - 1.05;
    // 0: lumpy, unresolved idea
    float rough = sph + (noise(p * 2.6 + uTime * .3) - .5) * .55;
    // 1: gyroid lattice clipped to a sphere (structure)
    float gy = abs(dot(sin(p * 4.), cos(p.zxy * 4.))) / 4. - .035;
    float lattice = max(gy, sph);
    // 2: smooth organic form
    float smooth_ = sph + sin(p.x * 2.) * sin(p.y * 2.) * sin(p.z * 2.) * .12;
    // 3: precise product: rounded capsule-box
    float product = sdRoundBox(p, vec3(.7, 1., .38), .34);
    float d = rough * w(0.) + lattice * w(1.) + smooth_ * w(2.) + product * w(3.);
    return d / max(w(0.) + w(1.) + w(2.) + w(3.), 1e-3);
  }
  vec3 normal(vec3 p){ vec2 e = vec2(.002, 0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx))); }

  ${INK_THEME}
  void main(){
    vec2 uv = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
    vec3 ro = vec3(0., 0., 4.2), rd = normalize(vec3(uv, -1.6));
    float t = 0., d; bool hit = false;
    for (int i = 0; i < 80; i++){ d = map(ro + rd * t); if (d < .002) { hit = true; break; } t += d * .8; if (t > 9.) break; }
    vec3 paper = vec3(.027, .027, .039), ink = vec3(.93, .93, .96);
    vec3 col = paper;
    if (hit){
      vec3 p = ro + rd * t, n = normal(p);
      vec3 l = normalize(vec3(.6, .8, .7));
      float dif = max(dot(n, l), 0.), fres = pow(1. - max(dot(n, -rd), 0.), 3.);
      // Pixel: 1-bit dot screen
      float cell = 7.;
      vec2 g = fract(gl_FragCoord.xy / cell) - .5;
      float dots = step(length(g), (1. - dif) * .55);
      vec3 cPixel = mix(paper, ink, dots);
      // Shape: plain matte lattice, lit softly (no moving highlight band)
      vec3 cShape = vec3(.12 + .5 * dif);
      // Detail: warm clay
      vec3 cDetail = vec3(.86, .82, .76) * (.35 + .75 * dif) ;
      // Ship: chrome, reflecting a studio of light strips
      vec3 r = reflect(rd, n);
      float strips = smoothstep(.85, 1., sin(r.y * 9. + r.x * 2.)) + smoothstep(.6, 1., r.y) * .6;
      vec3 cShip = vec3(.15 + .55 * dif);   // matte, no reflected strips   // matte: no glare
      col = cPixel * w(0.) + cShape * w(1.) + cDetail * w(2.) + cShip * w(3.);
      col /= max(w(0.) + w(1.) + w(2.) + w(3.), 1e-3);
    } else {
      // soft floor shadow under the object
      col += vec3(.06, .05, .1) * exp(-pow(length(uv - vec2(0., -.55)) * 3., 2.));
    }
    col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
    // the model itself is shaded smoothly in blue (no line filter); only the backdrop keeps the screen
    float Lm = clamp(dot(col, vec3(.3, .59, .11)), 0., 1.);
    vec3 model = mix(vec3(.12, .19, .36), vec3(.8, .86, .95), smoothstep(.0, 1.1, Lm) * .85);   // capped: no hot highlight on top
    gl_FragColor = vec4(hit ? model : inkTheme(col, gl_FragCoord.xy, 1.), 1.);
  }
`;

function Quad({ stage }: { stage: React.MutableRefObject<number> }) {
  const { size, pointer } = useThree();
  const u = useMemo(() => ({ uTime: { value: 0 }, uStage: { value: 0 }, uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2() } }), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: u, fragmentShader: frag,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  }), [u]);
  useFrame((_, dt) => {
    u.uTime.value += dt;
    u.uRes.value.set(size.width, size.height);
    u.uMouse.value.lerp(pointer, .03);
    u.uStage.value = THREE.MathUtils.damp(u.uStage.value, stage.current, 3, dt);
  });
  return <mesh frustumCulled={false}><planeGeometry args={[2, 2]} /><primitive object={mat} attach="material" /></mesh>;
}

export default function ProcessShader({ stage }: { stage: React.MutableRefObject<number> }) {
  return (
    <Canvas dpr={[1, 1.25]} gl={{ antialias: false }} style={{ position: 'absolute', inset: 0 }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}>
      <Quad stage={stage} />
    </Canvas>
  );
}

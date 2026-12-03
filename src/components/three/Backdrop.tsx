'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useWebGL } from './webgl';

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const frag = /* glsl */ `
  uniform float uTime, uSpeed;
  uniform vec2 uRes, uMouse;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.02+vec2(1.7,9.2); a*=.5; } return v; }

  void main(){
    float asp = uRes.x / uRes.y;
    vec2 p = (vUv - .5) * vec2(asp, 1.);
    vec2 m = uMouse * .5 * vec2(asp, 1.);
    float t = uTime * .025;

    // cursor pushes the liquid: a soft swirl that grows with pointer speed
    vec2 d = p - m; float r = length(d);
    float push = exp(-r * r * 10.) * (.25 + uSpeed * 2.);
    float ang = push * 2.2;
    p = m + mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * d;

    // one continuous paper surface for the whole site: soft drifting washes of pale blue, no lines.
    // Near the cursor the wash is smeared (the swirl above) and softened, like a slight lens blur moving with it.
    float f = fbm(p * 1.1 + vec2(t, -t));
    float wash = smoothstep(.35, .95, fbm(p * 1.4 + f * 1.6 - t));
    float g = exp(-dot(p - m, p - m) * 5.);
    float soft = fbm(p * .6 + f * .8 - t * 1.3);                       // low-frequency copy = the 'blurred' look
    wash = mix(wash, soft, g * .8);
    vec3 paper = vec3(.953, .945, .925);
    vec3 col = mix(paper, vec3(.85, .89, .96), wash * .45);
    col = mix(col, vec3(.88, .91, .97), g * (.25 + uSpeed * .6));      // faint cool bloom that follows the pointer
    col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) * .012;           // paper grain
    gl_FragColor = vec4(col, 1.);
  }
`;

function Field() {
  const { size, pointer } = useThree();
  const u = useMemo(() => ({
    uTime: { value: 0 }, uSpeed: { value: 0 },
    uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2() },
  }), []);
  const last = useMemo(() => new THREE.Vector2(), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, depthWrite: false }), [u]);
  useFrame((_, dt) => {
    u.uTime.value += dt;
    u.uRes.value.set(size.width, size.height);
    u.uMouse.value.lerp(pointer, .08);
    const sp = last.distanceTo(pointer) / Math.max(dt, 1e-3) * .02;
    u.uSpeed.value = THREE.MathUtils.damp(u.uSpeed.value, Math.min(sp, 1), 3, dt);
    last.copy(pointer);
  });
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

export default function Backdrop() {
  const ok = useWebGL();
  if (!ok) return <div className="fixed inset-0 -z-10" style={{ background: 'radial-gradient(ellipse at 50% 40%, #0d0d12, #07070a 70%)' }} />;
  return (
    <div className="fixed inset-0 -z-10">
      <Canvas dpr={[1, 1.5]} gl={{ antialias: false }} eventSource={typeof document !== 'undefined' ? document.body : undefined}>
        <Field />
      </Canvas>
    </div>
  );
}

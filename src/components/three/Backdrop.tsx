'use client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';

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

    // deep space: near-black, slow nebula wisps, an iridescent halo under the cursor
    float f = fbm(p * 1.2 + vec2(t, -t));
    float neb = smoothstep(.45, .95, fbm(p * 1.6 + f * 1.8 - t));
    vec3 spectral = .5 + .5 * cos(6.2832 * (vec3(0., .33, .67) + f * .9 + t * 2.));
    float g = exp(-dot(p - m, p - m) * 4.);
    vec3 col = vec3(.027, .027, .039) + spectral * neb * .045 + spectral * g * .09;
    // a few faint stars
    vec2 sc = floor(gl_FragCoord.xy / 3.);
    col += step(.9985, hash(sc)) * .35 * (.5 + .5 * sin(uTime * 2. + hash(sc + 1.) * 30.));
    col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 255.;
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
  return (
    <div className="fixed inset-0 -z-10">
      <Canvas dpr={[1, 1.5]} gl={{ antialias: false }} eventSource={typeof document !== 'undefined' ? document.body : undefined}>
        <Field />
      </Canvas>
    </div>
  );
}

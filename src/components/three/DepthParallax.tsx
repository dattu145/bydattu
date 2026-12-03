'use client';
import { useFrame, useThree, useLoader } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { Suspense, useMemo, useState, useEffect } from 'react';
import * as THREE from 'three';

const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const frag = /* glsl */ `
  uniform sampler2D uImage; uniform sampler2D uDepth;
  uniform vec2 uMouse; uniform float uStrength; uniform vec2 uCover;
  varying vec2 vUv;
  void main(){
    vec2 uv = (vUv - .5) * uCover + .5;
    // iterative lookup into the depth field: cleaner edges than a single offset
    vec2 off = uMouse * uStrength;
    vec2 cur = uv;
    for (int i = 0; i < 6; i++) {
      float d = texture2D(uDepth, cur).r;
      cur = uv + off * (d - .5);
    }
    vec3 col = texture2D(uImage, cur).rgb;
    float d = texture2D(uDepth, cur).r;
    col = mix(col * .82, col, smoothstep(.1, .7, d)); // far planes sink back
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
  }
`;

function Scene({ image, depth, strength }: { image: string; depth: string; strength: number }) {
  const [img, dep] = useLoader(THREE.TextureLoader, [image, depth]);
  img.colorSpace = THREE.SRGBColorSpace;
  const { size, pointer } = useThree();
  const u = useMemo(() => ({
    uImage: { value: img }, uDepth: { value: dep }, uMouse: { value: new THREE.Vector2() },
    uStrength: { value: strength }, uCover: { value: new THREE.Vector2(1, 1) },
  }), [img, dep, strength]);
  const target = useMemo(() => new THREE.Vector2(), []);
  useFrame((s, dt) => {
    const el = img.image as HTMLImageElement;
    const ia = el.width / el.height, ca = size.width / size.height;
    u.uCover.value.set(ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
    const t = s.clock.elapsedTime;
    target.set(pointer.x + Math.sin(t * .4) * .15, pointer.y + Math.cos(t * .3) * .1);
    u.uMouse.value.lerp(target, Math.min(1, dt * 4));
  });
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <primitive object={useMemo(() => new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u }), [u])} attach="material" />
    </mesh>
  );
}

/**
 * Photo + grayscale depth map (white = near) gives real-time 2.5D parallax.
 * Shows a soft accent gradient until the images exist in /public/images.
 */
export default function DepthParallax({ image, depth, strength = 0.035, accent = '#2997ff', className = '' }:
  { image: string; depth: string; strength?: number; accent?: string; className?: string }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all([image, depth].map(src => new Promise<boolean>(res => {
      const i = new Image(); i.onload = () => res(true); i.onerror = () => res(false); i.src = src;
    }))).then(r => alive && setOk(r.every(Boolean)));
    return () => { alive = false; };
  }, [image, depth]);

  return (
    <div className={`relative overflow-hidden ${className}`}
      style={accent === 'transparent' ? undefined : { background: `radial-gradient(120% 90% at 30% 20%, ${accent}55, transparent 60%), radial-gradient(90% 80% at 80% 90%, ${accent}22, #0b0b0e 70%)` }}>
      {ok && (
        <Canvas dpr={[1, 2]} style={{ position: 'absolute', inset: 0 }} eventSource={typeof document !== 'undefined' ? document.body : undefined}>
          <Suspense fallback={null}><Scene image={image} depth={depth} strength={strength} /></Suspense>
        </Canvas>
      )}
    </div>
  );
}

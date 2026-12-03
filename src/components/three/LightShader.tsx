'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useMemo } from 'react';
import * as THREE from 'three';
import { INK_THEME } from './theme';

/**
 * A dark room lit by the cursor: volumetric god-rays streaming from the light,
 * drifting dust motes that only glint inside the beam.
 */
const frag = /* glsl */ `
  uniform float uTime; uniform vec2 uRes, uMouse;
  varying vec2 vUv;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.1; a*=.5; } return v; }

  ${INK_THEME}
  void main(){
    float asp = uRes.x / uRes.y;
    vec2 p = vUv * vec2(asp, 1.);
    vec2 L = (uMouse * .5 + .5) * vec2(asp, 1.);          // light sits at the cursor
    vec3 gold = vec3(.89, .77, .54);
    // god-rays: march toward the light through drifting smoke, accumulating what isn't occluded
    vec2 dir = (L - p) / 24.;
    vec2 q = p; float shafts = 0., w = 1.;
    for (int i = 0; i < 24; i++){
      q += dir;
      float smoke = smoothstep(.35, .8, fbm(q * 3. + vec2(uTime * .05, -uTime * .03)));
      shafts += (1. - smoke) * w * .045;
      w *= .96;
    }
    float d = length(p - L);
    float core = exp(-d * d * 16.);
    float halo = exp(-d * 4.5) * .3;
    vec3 col = vec3(.02, .02, .028);
    col += gold * shafts * exp(-d * 2.6) * .22;
    col += vec3(1., .96, .88) * core * .5 + gold * halo * .4;
    // dust motes: tiny specks that only glint inside the beam
    vec2 g = p * 90. + vec2(uTime * .6, uTime * 1.1);
    vec2 cell = floor(g), f = fract(g) - .5;
    float h = hash(cell);
    float mote = step(.985, h) * smoothstep(.12, 0., length(f + (hash(cell + 7.) - .5) * .5));
    col += vec3(1., .95, .85) * mote * exp(-d * 2.2) * (.6 + .4 * sin(uTime * 3. + h * 40.));
    col += (hash(gl_FragCoord.xy + fract(uTime)) - .5) / 255.;
    gl_FragColor = vec4(inkTheme(col, gl_FragCoord.xy, 1.), 1.);
  }
`;

function Quad() {
  const { size, pointer } = useThree();
  const u = useMemo(() => ({ uTime: { value: 0 }, uRes: { value: new THREE.Vector2() }, uMouse: { value: new THREE.Vector2(.2, .1) } }), []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: u, fragmentShader: frag,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  }), [u]);
  useFrame((_, dt) => { u.uTime.value += dt; u.uRes.value.set(size.width, size.height); u.uMouse.value.lerp(pointer, .08); });
  return <mesh frustumCulled={false}><planeGeometry args={[2, 2]} /><primitive object={mat} attach="material" /></mesh>;
}

export default function LightShader() {
  return (
    <Canvas dpr={[1, 1.5]} gl={{ antialias: false }} style={{ position: 'absolute', inset: 0 }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined}>
      <Quad />
    </Canvas>
  );
}

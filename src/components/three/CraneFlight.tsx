'use client';
import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODELS } from '@/content/site';

/* Home hero: a paper crane (Sketchfab, juang3d) flies through the DotMorph cluster. Its wings flap via a vertex
   bend, its creases are drawn in blue, and every frame it reports where it is on screen (NDC + velocity) so the
   dots can part around it and pick up its blue "ink". Removable with HERO_VISUAL in page.tsx. */

export type CraneState = { x: number; y: number; vx: number; vy: number; on: boolean };

const flapU = { uFlap: { value: 0 }, uDis: { value: 0 } };
// paper-burn dissolve: value noise over the model; fragments under the threshold vanish, a blue ember band rims each hole
const NOISE = `varying vec3 vP;
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float burn() { return vn(vP * 2.2) * .65 + vn(vP * 6.) * .35 + (vP.z + .2) * .12; }
`;
function addFlap(m: THREE.Material) {
  m.onBeforeCompile = s => {
    s.uniforms.uFlap = flapU.uFlap; s.uniforms.uDis = flapU.uDis;
    s.fragmentShader = 'uniform float uDis;\n' + NOISE + s.fragmentShader
      .replace('void main() {', 'void main() {\n  float bn = burn() - (uDis * 1.25 - .08); if (uDis > .001 && bn < 0.) discard;')
      .replace('#include <premultiplied_alpha_fragment>', 'if (uDis > .001) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.33, .47, .71), smoothstep(.1, 0., bn));\n#include <premultiplied_alpha_fragment>');
    s.vertexShader = 'uniform float uFlap;\nvarying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n  vP = position;\n  float wx = clamp(abs(position.x) / 1.6, 0., 1.);\n  transformed.z += wx * wx * uFlap;\n  transformed.x *= 1. - wx * abs(uFlap) * .12;');
  };
  return m;
}

type P = { out: React.MutableRefObject<CraneState>; scroll?: React.MutableRefObject<number> };
const sm = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const HOME = new THREE.Vector3(2.45, 0, 0), HOME_M = new THREE.Vector3(0, -1.5, 0);   // mobile: the cluster sits under the text                                     // centre of the dot cluster in world space

function Crane({ out, scroll }: P) {
  const { scene } = useGLTF(MODELS.crane.file);
  const obj = useMemo(() => {
    const g = new THREE.Group(), paper = addFlap(new THREE.MeshStandardMaterial({ color: '#fbfaf6', flatShading: true, side: THREE.DoubleSide, roughness: .9 }));
    const crease = addFlap(new THREE.LineBasicMaterial({ color: '#5377b6' }));
    scene.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      const pos = m.geometry.getAttribute('position'); if (pos.count <= 4) return;   // skip the baked shadow plane
      g.add(new THREE.Mesh(m.geometry, paper));
      g.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 15), crease));
    });
    g.rotation.x = -Math.PI / 2;                                                     // model is z-up
    const w = new THREE.Group(); w.add(g); w.scale.setScalar(.3);
    return w;
  }, [scene]);
  const prev = useRef(new THREE.Vector3()), v = new THREE.Vector3(), look = new THREE.Vector3(), ndc = new THREE.Vector3(), last = useRef(new THREE.Vector2());
  const dir = useRef(new THREE.Vector3(-1, 0, 0)), bank = useRef(0), q = useMemo(() => new THREE.Quaternion(), []), m4 = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock, camera, gl, size }, dt) => {
    const t = clock.elapsedTime * .55, mob = size.width < 768, amp = mob ? .55 : 1;
    obj.scale.setScalar(mob ? .18 : .3);
    // a looping lissajous flight through (and in front of / behind) the cluster; tighter and smaller on phones
    const p = new THREE.Vector3(Math.sin(t) * 1.6 * amp, (Math.sin(t * 2) * .8 + Math.sin(t * .5) * .25) * amp, Math.cos(t) * 1).add(mob ? HOME_M : HOME);
    // scroll exit: the crane swoops right up to the lens (macro close-up), then climbs out over the camera
    const f = sm(scroll?.current ?? 0);
    if (f > 0) {
      const a = sm(f / .55), b = sm((f - .45) / .55);
      const close = new THREE.Vector3(.55, .1, 7.35), gone = new THREE.Vector3(-3.2, 2.9, 6.2);
      p.lerp(close, a).lerp(gone, b);
      const cam = camera as THREE.PerspectiveCamera, fov = 34 - a * 13 + b * 9;
      if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
      camera.position.set(-a * .3, .4 + a * .15, 9);
    }
    flapU.uDis.value = 0;   // burn shader kept but off (the dots perish instead)
    obj.visible = f < .98 && p.z < camera.position.z - 1.2;
    v.subVectors(p, prev.current); prev.current.copy(p);
    obj.position.copy(p);
    // heading comes from the path's tangent (not frame-to-frame motion, which jitters when the scroll stops),
    // and every turn is eased so the bird never snaps
    const want = new THREE.Vector3(Math.cos(t) * 1.6, Math.cos(t * 2) * 1.6 + Math.cos(t * .5) * .125, -Math.sin(t)).normalize();
    if (f > 0) {
      // during the scroll exit, face the way the bird is really moving (scrolling back makes it turn round);
      // when the scroll stops the motion is ~0, so keep the current heading instead of jittering
      const speed = v.length() / Math.max(dt, 1e-3);
      want.copy(speed > .25 ? v.clone().normalize() : dir.current);
    }
    const k = 1 - Math.exp(-dt * 4), before = dir.current.clone();
    dir.current.lerp(want, k).normalize();
    const turn = before.cross(dir.current).y / Math.max(dt, 1e-3);
    bank.current += (Math.max(-.7, Math.min(.7, -turn * .9)) - bank.current) * (1 - Math.exp(-dt * 3));
    look.copy(p).add(dir.current);
    m4.lookAt(look, p, obj.up); q.setFromRotationMatrix(m4);
    obj.quaternion.copy(q); obj.rotateZ(bank.current);
    // flap on the climbs, glide on the dives
    const climb = Math.max(0, v.y / Math.max(dt, 1e-3));
    flapU.uFlap.value = Math.sin(clock.elapsedTime * 9) * (.25 + Math.min(1, climb * .8) * .5) * (1 + f * 1.4);
    ndc.copy(p).project(camera);
    const r = gl.domElement.getBoundingClientRect();                                // report client pixels for the dots
    const o = out.current; o.vx = ndc.x - last.current.x; o.vy = ndc.y - last.current.y; o.x = r.left + (ndc.x * .5 + .5) * r.width; o.y = r.top + (-ndc.y * .5 + .5) * r.height; o.on = f < .5;
    last.current.set(ndc.x, ndc.y);
  });
  return <primitive object={obj} />;
}

export default function CraneFlight({ out, scroll }: P) {
  return (
    <Canvas dpr={[1, 2]} gl={{ alpha: true, antialias: true }} camera={{ position: [0, .4, 9], fov: 34 }} style={{ pointerEvents: 'none' }}>
      <ambientLight intensity={1.6} />
      <directionalLight position={[-3, 5, 4]} intensity={2.2} />
      <directionalLight position={[4, -2, 2]} intensity={.5} color="#c9d6f0" />
      <Suspense fallback={null}><Crane out={out} scroll={scroll} /></Suspense>
    </Canvas>
  );
}
useGLTF.preload(MODELS.crane.file);

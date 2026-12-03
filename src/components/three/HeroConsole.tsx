'use client';
import { useFrame, useThree, createPortal } from '@react-three/fiber';
import { Canvas } from './PausableCanvas';
import { useGLTF, Environment, Lightformer } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MODELS } from '@/content/site';
import { useWebGL } from './webgl';

/** Hero centrepiece: a retro handheld floats in the dark. On scroll the camera dives into its screen and a
 *  post shader pixelates + crushes the frame to a 4-tone LCD palette (ordered dither) until the whole view
 *  *is* the handheld's screen, then the DOM pixel interface takes over. */
export const LCD = ['#141414', '#555550', '#a8a8a0', '#e8e8e2'];

/** the laptop's screen: a tiny "bydattu.os" desktop whose window already shows the game, in the LCD palette */
function paintScreen() {
  const W = 480, H = 316, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = LCD[3]; g.fillRect(0, 0, W, H);
  g.fillStyle = LCD[0]; g.fillRect(0, 0, W, 18);
  g.fillStyle = LCD[3]; g.font = 'bold 11px monospace'; g.fillText('bydattu.os', 8, 13); g.fillText('portfolio  ai  design', W - 170, 13);
  // window
  g.fillStyle = LCD[0]; g.fillRect(40, 40, W - 80, H - 80);
  g.fillStyle = LCD[2]; g.fillRect(44, 58, W - 88, H - 102);
  g.fillStyle = LCD[3]; g.font = '10px monospace'; g.fillText('world_1-1.exe', 50, 52);
  g.fillStyle = LCD[1]; for (let x = 44; x < W - 44; x += 16) g.fillRect(x + 1, H - 70, 14, 26);
  g.fillStyle = LCD[3]; [[90, 150], [170, 125], [250, 150]].forEach(([x, y]) => g.fillRect(x, y, 30, 18));
  g.fillStyle = LCD[0]; g.fillRect(70, H - 92, 12, 20);
  g.font = 'bold 18px monospace'; g.fillText('PRESS START', 170, 110);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
  t.center.set(.5, .5); t.rotation = Math.PI / 2;   // the model's screen UVs run sideways
  return t;
}

function Handheld({ scroll }: { scroll: React.MutableRefObject<number> }) {
  const { scene } = useGLTF(MODELS.laptop.file);
  const pivot = useRef<THREE.Group>(null!);
  const { pointer, camera } = useThree();
  const obj = useMemo(() => {
    const s = scene.clone(true);
    const screen = paintScreen();
    let scrMesh: THREE.Mesh | null = null;
    s.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      if ((m.material as THREE.Material).name === 'Screen') {
        const n = new THREE.MeshBasicMaterial({ map: screen, toneMapped: false }); n.name = 'Screen'; m.material = n; scrMesh = m;
      }
    });
    const wrap = new THREE.Group(); wrap.add(s); wrap.updateMatrixWorld(true);
    const scr = scrMesh as THREE.Mesh | null;
    // turn the model so the screen faces the camera (+Z), long side horizontal, base below
    if (scr) {
      const nrm = new THREE.Vector3().fromBufferAttribute(scr.geometry.attributes.normal as THREE.BufferAttribute, 0)
        .applyMatrix3(new THREE.Matrix3().getNormalMatrix(scr.matrixWorld)).normalize();
      s.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(nrm, new THREE.Vector3(0, 0, 1)));
      wrap.updateMatrixWorld(true);
      const sb = new THREE.Box3().setFromObject(scr), sz = new THREE.Vector3(); sb.getSize(sz);
      if (sz.y > sz.x) { s.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)); wrap.updateMatrixWorld(true); }
      const all = new THREE.Box3().setFromObject(wrap).getCenter(new THREE.Vector3());
      const sc0 = new THREE.Box3().setFromObject(scr).getCenter(new THREE.Vector3());
      if (all.y > sc0.y) { s.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI)); wrap.updateMatrixWorld(true); }
    }
    const b = new THREE.Box3().setFromObject(wrap), size = new THREE.Vector3();
    b.getSize(size);
    const k = 3.2 / Math.max(size.x, size.y, size.z);
    s.scale.multiplyScalar(k); wrap.updateMatrixWorld(true);
    // centre on the screen so the dive lands dead-centre on it
    const box = scr ? new THREE.Box3().setFromObject(scr) : new THREE.Box3().setFromObject(wrap);
    const sc = box.getCenter(new THREE.Vector3()), ss = box.getSize(new THREE.Vector3());
    s.position.sub(sc);
    const fill = (Math.max(ss.y, ss.x / (16 / 9)) / 2) / Math.tan(THREE.MathUtils.degToRad(35 / 2)) * .8;
    return { obj: wrap, fill };
  }, [scene]);
  useFrame((st, dt) => {
    const s = scroll.current, t = st.clock.elapsedTime, ss = THREE.MathUtils.smoothstep;
    const dive = ss(s, .12, .55);
    const p = pivot.current;
    // idle: hover + cursor tilt; diving: straighten to face the camera
    p.rotation.y = THREE.MathUtils.damp(p.rotation.y, THREE.MathUtils.lerp(-.35 + pointer.x * .3 + Math.sin(t * .4) * .06, 0, dive), 4, dt);
    p.rotation.x = THREE.MathUtils.damp(p.rotation.x, THREE.MathUtils.lerp(.12 - pointer.y * .2, 0, dive), 4, dt);
    p.position.y = Math.sin(t * .9) * .05 * (1 - dive);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, THREE.MathUtils.lerp(obj.fill * 2.1, obj.fill + .02, dive * dive), 5, dt);
    camera.lookAt(0, 0, 0);
  });
  return <group ref={pivot}><primitive object={obj.obj} /></group>;
}

const postVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const postFrag = /* glsl */ `
  uniform sampler2D tScene; uniform float uAmt, uTime; uniform vec2 uRes;
  uniform vec3 c0, c1, c2, c3;
  varying vec2 vUv;
  float bayer(vec2 p){
    vec2 q = mod(p, 4.);
    int i = int(q.x) + int(q.y) * 4;
    float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
    for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16.;
    return 0.;
  }
  uniform float uScroll;
  // background: flying through soft clouds. Layers of fbm cloud drift toward the camera (each layer grows,
  // fades in from the distance and dissolves as it passes), lit by a warm sun glowing behind the console.
  // On scroll the flight speeds up and zoom-blurs: you burst through the clouds into the screen.
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; mat2 r = mat2(.8, .6, -.6, .8);
    for (int i = 0; i < 5; i++){ v += a * vn(p); p = r * p * 2.03 + 1.7; a *= .5; } return v; }
  vec3 mesh(vec2 p, float t){
    // sky: pale blue-grey at the top, warm cream at the bottom, a sun glow in the middle
    vec3 sky = mix(vec3(.93, .91, .87), vec3(.80, .86, .93), smoothstep(-.6, .6, p.y));
    float sun = exp(-dot(p, p) * 3.);
    sky += vec3(1., .85, .6) * sun * .35 + vec3(1., .95, .85) * exp(-dot(p, p) * 18.) * .4;
    vec3 col = sky;
    for (int i = 0; i < 4; i++) {
      float d = fract(float(i) / 4. + t * .05);                // 0 = far away, 1 = passing the camera
      float sc = mix(3.5, .5, d);
      vec2 q = p * sc + vec2(float(i) * 7.3, float(i) * 3.1) + vec2(t * .03, 0.);
      float n = fbm(q + .6 * fbm(q * 1.7 + t * .04));
      float den = smoothstep(.45, .8, n);
      float fade = smoothstep(0., .3, d) * smoothstep(1., .7, d);
      // lighting: brighter on the side facing the sun, soft grey undersides
      float lit = clamp(.55 + (fbm(q + vec2(.15, .15)) - n) * -3. + sun * .6, 0., 1.2);
      vec3 cloud = mix(vec3(.74, .76, .82), vec3(1., .985, .96), lit) + vec3(1., .8, .55) * sun * .25 * lit;
      col = mix(col, cloud, den * fade * .9);
    }
    return col;
  }
  void main(){
    float asp = uRes.x / uRes.y;
    vec2 bp = (vUv - .5) * vec2(asp, 1.);
    float blur = smoothstep(.04, .4, uScroll);
    float speed = uTime * (1. + blur * 6.);
    vec3 bgc = vec3(0.);
    for (int i = 0; i < 4; i++) { float k = 1. - float(i) * blur * .1; bgc += mesh(bp * k, speed); }
    bgc /= 4.;
    vec3 back = bgc + (fract(sin(dot(gl_FragCoord.xy, vec2(12.9, 78.2))) * 43758.5) - .5) / 255.;   // dither vs banding
    float px = floor(mix(1., 9., uAmt));                         // pixels grow as we dive in
    vec2 cell = floor(gl_FragCoord.xy / px);
    vec2 uv = (cell + .5) * px / uRes;
    vec4 src = texture2D(tScene, uAmt > .01 ? uv : vUv);
    float l = dot(src.rgb, vec3(.299, .587, .114));
    l = clamp((l - .5) * 1.1 + .5, 0., 1.);
    float q = clamp(l + (bayer(cell) - .5) * .3, 0., .999) * 4.;
    vec3 lcd = q < 1. ? c0 : q < 2. ? c1 : q < 3. ? c2 : c3;
    vec3 col = mix(src.rgb, lcd, step(.08, uAmt));                 // snap to the LCD palette, no crossfade
    vec3 bgl = uAmt > .2 ? lcd : back;
    col = mix(bgl, col, src.a);
    // hard block wipe from the centre out into the blank game screen (each 32px block flips at once)
    vec2 blk = floor(gl_FragCoord.xy / 32.);
    vec2 bc = (blk * 32. + 16.) / uRes - .5; bc.x *= asp;
    float order = length(bc) * .9 + fract(sin(dot(blk, vec2(12.9, 78.2))) * 43758.5) * .15;
    float w = smoothstep(.78, 1., uAmt) * 1.15;
    if (order < w) col = c3;
    else if (order < w + .04 && w > 0.) col = c0;                   // dark leading edge
    gl_FragColor = vec4(col, 1.);
  }
`;

function Post({ scroll }: { scroll: React.MutableRefObject<number> }) {
  const { gl, size, camera, viewport } = useThree();
  const scene = useMemo(() => new THREE.Scene(), []);
  const fbo = useMemo(() => new THREE.WebGLRenderTarget(4, 4, { samples: 4 }), []);
  const ortho = useMemo(() => new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), []);
  const hex = (h: string) => new THREE.Color(h).convertSRGBToLinear();
  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: postVert, fragmentShader: postFrag, transparent: true,
    uniforms: { tScene: { value: fbo.texture }, uAmt: { value: 0 }, uScroll: { value: 0 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2() },
      c0: { value: hex(LCD[0]) }, c1: { value: hex(LCD[1]) }, c2: { value: hex(LCD[2]) }, c3: { value: hex(LCD[3]) } },
  }), [fbo]);
  useEffect(() => { const d = viewport.dpr; fbo.setSize(size.width * d, size.height * d); mat.uniforms.uRes.value.set(size.width * d, size.height * d); }, [size, viewport.dpr, fbo, mat]);
  useFrame((st, dt) => {
    mat.uniforms.uTime.value += dt;
    mat.uniforms.uAmt.value = THREE.MathUtils.smoothstep(scroll.current, .3, .62);
    mat.uniforms.uScroll.value = THREE.MathUtils.damp(mat.uniforms.uScroll.value, scroll.current, 6, dt);
    gl.setRenderTarget(fbo); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(st.scene, camera);
    gl.setRenderTarget(null); gl.clear(); gl.render(scene, ortho);
  }, 1);
  return createPortal(<mesh frustumCulled={false} material={mat}><planeGeometry args={[2, 2]} /></mesh>, scene);
}

export default function HeroConsole({ scroll }: { scroll: React.MutableRefObject<number> }) {
  const ok = useWebGL();
  if (!ok) return null;   // no WebGL: the hero stays dark and the pixel game (2D canvas) still works
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5.2], fov: 35, near: .05 }} gl={{ antialias: true, alpha: true }}
      eventSource={typeof document !== 'undefined' ? document.body : undefined} eventPrefix="client">
      <Environment resolution={256}>
        <Lightformer intensity={2.6} position={[0, 4, 3]} scale={[8, 2, 1]} />
        <Lightformer intensity={1.2} position={[-5, 0, 2]} scale={[2, 6, 1]} />
        <Lightformer intensity={.8} color="#e3c58a" position={[5, -1, 1]} scale={[2, 5, 1]} />
      </Environment>
      <directionalLight position={[2, 3, 5]} intensity={.6} />
      <Handheld scroll={scroll} />
      <Post scroll={scroll} />
    </Canvas>
  );
}
useGLTF.preload(MODELS.laptop.file);

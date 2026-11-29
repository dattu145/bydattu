import * as THREE from 'three';

/**
 * "Construction" material for any GLTF scene:
 *  - above the scan line: a floating wireframe ghost, pieces drifting apart
 *  - at the scan line: a hot signal-orange weld seam
 *  - below: the finished solid (keeps the model's own texture)
 *  - around the cursor: an x-ray window back into the wireframe
 */
export type ConstructUniforms = ReturnType<typeof makeUniforms>;

export function makeUniforms() {
  return {
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uTheme: { value: 0 },
    uExplode: { value: 1 },
    uMinY: { value: 0 }, uMaxY: { value: 1 },
    uMouse: { value: new THREE.Vector3(999, 999, 999) },
    uRadius: { value: 0 },
    uWire: { value: 1 },
    uRootWorld: { value: new THREE.Matrix4() },
    uInk: { value: new THREE.Color('#000000') },
    uBone: { value: new THREE.Color('#f4f5f7') },
    uSignal: { value: new THREE.Color('#0b0b0c') },
  };
}

const vert = /* glsl */ `
  uniform float uProgress, uTime, uExplode, uMinY, uMaxY;
  uniform mat4 uLocal, uRootWorld;
  attribute vec3 aBary;
  attribute float aRand;
  varying vec3 vBary, vNormal, vView, vRoot;
  varying vec2 vUv;
  varying float vH, vCut;

  void main(){
    vec4 root = uLocal * vec4(position, 1.);
    float h = (root.y - uMinY) / (uMaxY - uMinY);
    float cut = uProgress * 1.25 - .12;
    float pending = smoothstep(cut, cut + .22, h);

    // unbuilt triangles drift outward and upward, like parts waiting to be placed
    vec3 n = normalize(mat3(uLocal) * normal);
    vec3 drift = n * aRand * .35 + vec3(0., .25 + aRand * .3, 0.);
    drift += .04 * vec3(sin(uTime + aRand * 30.), cos(uTime * .8 + aRand * 20.), 0.);
    root.xyz += drift * pending * uExplode * (uMaxY - uMinY) * .06;

    vRoot = root.xyz; vH = h; vCut = cut; vBary = aBary; vUv = uv;
    vec4 world = uRootWorld * root;
    vNormal = normalize(mat3(uRootWorld) * n);
    vView = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const frag = /* glsl */ `
  uniform float uTime, uTheme, uRadius, uWire;
  uniform vec3 uMouse, uInk, uBone, uSignal;
  uniform sampler2D uMap; uniform float uHasMap;
  varying vec3 vBary, vNormal, vView, vRoot;
  varying vec2 vUv;
  varying float vH, vCut;

  void main(){
    vec3 fg = mix(uBone, uInk, uTheme);
    // anti-aliased triangle edges from barycentrics
    vec3 fw = fwidth(vBary);
    vec3 e = smoothstep(vec3(0.), fw * 1.3, vBary);
    float wire = 1. - min(min(e.x, e.y), e.z);

    float built = step(vH, vCut);
    float xray = 1. - smoothstep(uRadius * .85, uRadius, distance(vRoot, uMouse));
    float seam = smoothstep(.018, 0., abs(vH - vCut));

    vec3 n = normalize(gl_FrontFacing ? vNormal : -vNormal);
    float diff = max(dot(n, normalize(vec3(.4, .8, .6))), 0.);
    float fres = pow(1. - max(dot(n, vView), 0.), 3.);

    // solid: model texture (if any) lit softly, pulled toward the palette
    vec3 base = mix(vec3(.82, .79, .74), vec3(.16, .16, .18), uTheme);
    if (uHasMap > .5) base = mix(base, texture2D(uMap, vUv).rgb, .55);
    vec3 solid = base * (.35 + .75 * diff) + fres * mix(uBone, uSignal, .35) * .6;

    // construction lines: scanning horizontal hatch on unbuilt parts
    float hatch = smoothstep(.9, 1., sin(vRoot.y * 160. - uTime * 3.)) * .25;

    vec3 col; float a;
    if (built > .5 && xray < .5) {
      col = solid; a = 1.;
      col = mix(col, fg, wire * .08 * uWire);
    } else {
      float lineA = (wire * (built > .5 ? .95 : .55) + hatch * (1. - built)) * uWire;
      if (lineA < .02) discard;
      col = built > .5 ? uSignal : fg; a = lineA;
    }
    col = mix(col, uSignal * 1.6, seam);
    a = max(a, seam);
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

/** Turns every mesh under `root` into a construction mesh. Returns bounds in root space. */
export function prepareConstruct(root: THREE.Object3D, u: ConstructUniforms, fit = 2.2) {
  // normalise size + centre
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const s = fit / Math.max(...box.getSize(new THREE.Vector3()).toArray());
  root.scale.multiplyScalar(s);
  root.updateMatrixWorld(true);
  box.setFromObject(root);
  root.position.sub(box.getCenter(new THREE.Vector3()));
  root.updateMatrixWorld(true);
  box.setFromObject(root);
  u.uMinY.value = box.min.y; u.uMaxY.value = box.max.y;

  const meshes: THREE.Mesh[] = [];
  root.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const mesh of meshes) {
    let g = mesh.geometry as THREE.BufferGeometry;
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes.normal) g.computeVertexNormals();
    const count = g.attributes.position.count;
    const bary = new Float32Array(count * 3), rnd = new Float32Array(count);
    for (let i = 0; i < count; i += 3) {
      bary.set([1, 0, 0, 0, 1, 0, 0, 0, 1], i * 3);
      const r = Math.random(); rnd[i] = rnd[i + 1] = rnd[i + 2] = r;
    }
    g.setAttribute('aBary', new THREE.BufferAttribute(bary, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
    mesh.geometry = g;

    // mesh → root-space matrix so the scan line is the same for every part
    const local = mesh.matrixWorld.clone(); // root is detached here, so this is pivot space
    const old = mesh.material as THREE.MeshStandardMaterial;
    const map = old && 'map' in old ? old.map : null;
    mesh.material = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, side: THREE.DoubleSide,
      uniforms: { ...u, uLocal: { value: local }, uMap: { value: map }, uHasMap: { value: map ? 1 : 0 } },
    });
    mesh.frustumCulled = false;
  }
  return box;
}

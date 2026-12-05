'use client';
import { useEffect, useRef, useState } from 'react';

/* Capabilities backdrop: a soft colour wash on the stone page colour. Broad pools of pale blue and warm
   tint slowly slide into one another, like light moving across paper. No lines or pattern.
   Plain WebGL at reduced resolution, paused when off screen, so it costs next to nothing (phones included). */

const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform float uT;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes, p = uv * vec2(uRes.x / uRes.y, 1.);
  float t = uT * .04;
  vec3 stone = vec3(.953, .945, .925);
  vec3 sky = vec3(.86, .90, .97), warm = vec3(.98, .91, .85), mist = vec3(.92, .93, .97);
  // domain-warped low-frequency noise: broad, soft pools of tint that slowly slide into one another
  vec2 q = vec2(n(p * 1.1 + t), n(p * 1.1 - t * .8 + 7.3));
  float a = n(p * .9 + q * 1.4 + vec2(t * .6, 0.)), c = n(p * .8 - q * 1.2 + vec2(0., t * .5) + 3.1);
  vec3 col = stone;
  col = mix(col, sky, smoothstep(.45, .85, a) * .75);
  col = mix(col, warm, smoothstep(.5, .9, c) * .6);
  col = mix(col, mist, smoothstep(.6, 1., a * c * 1.8) * .4);
  col += (h(gl_FragCoord.xy) - .5) * .006;   // a hair of dither so the gradients don't band
  gl_FragColor = vec4(col, 1.);
}`;

export default function CapsBackdrop({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => setPhone(matchMedia('(max-width: 767px)').matches), []);
  useEffect(() => {
    if (phone !== false || !ref.current) return;
    const cv = ref.current, gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.style.display = 'none'; return; }   // never show a black box
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(pr, 'uRes'), uT = gl.getUniformLocation(pr, 'uT');
    const scale = .4;   // render below screen resolution: the image is soft anyway
    const size = () => { cv.width = Math.max(1, cv.clientWidth * scale); cv.height = Math.max(1, cv.clientHeight * scale); gl.viewport(0, 0, cv.width, cv.height); };
    size(); const ro = new ResizeObserver(size); ro.observe(cv);
    let raf = 0, on = false, last = 0;
    const loop = (ms: number) => {
      raf = requestAnimationFrame(loop);
      if (ms - last < 33) return; last = ms;   // ~30fps is plenty for a slow drift
      gl.uniform2f(uRes, cv.width, cv.height); gl.uniform1f(uT, ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(loop); }
      else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    });
    io.observe(cv);
    return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
  }, [phone]);
  // phones get the same wash as a still CSS gradient: no extra GPU work next to the 3D stage
  if (phone !== false) return <div aria-hidden className={`absolute inset-0 ${className}`} style={{ background:
    'radial-gradient(60% 45% at 80% 70%, rgba(206,219,242,.75), transparent 70%), radial-gradient(55% 40% at 15% 15%, rgba(250,229,212,.7), transparent 70%)' }} />;
  return <canvas ref={ref} aria-hidden className={`absolute inset-0 w-full h-full ${className}`} />;
}

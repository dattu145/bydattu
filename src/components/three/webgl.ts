'use client';
import { useEffect, useState } from 'react';

let cached: boolean | null = null;

/** true if the browser can create a WebGL context (hardware acceleration may be off / blocklisted) */
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    cached = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();   // free the probe context right away
  } catch { cached = false; }
  return cached;
}

/** null until checked on the client, then true / false */
export function useWebGL() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => { setOk(hasWebGL()); }, []);
  return ok;
}

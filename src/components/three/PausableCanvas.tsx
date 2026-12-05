'use client';
import { Component, createContext, useContext, useEffect, type ComponentProps, type ReactNode } from 'react';
import { useWebGL } from './webgl';
import { Canvas as R3FCanvas, useThree } from '@react-three/fiber';

/** Set by <Lazy>: false while the section is off-screen. Scenes outside a Lazy are always live. */
export const SceneVisible = createContext(true);
const PHONE = typeof window !== 'undefined' && matchMedia('(max-width: 767px)').matches;

/** Switches the render loop off while hidden, and restarts it on return
 *  (R3F does not resume by itself when going from 'never' back to 'always'). */
function LoopControl({ visible, mode }: { visible: boolean; mode: 'always' | 'demand' | 'never' }) {
  const setFrameloop = useThree(s => s.setFrameloop), invalidate = useThree(s => s.invalidate);
  useEffect(() => { setFrameloop(visible ? mode : 'never'); if (visible) invalidate(); }, [visible, mode, setFrameloop, invalidate]);
  return null;
}

/** Drop-in for R3F's Canvas: the scene stays loaded but stops rendering while off-screen,
 *  so returning to it is instant and hidden sections cost nothing per frame. */
/** A renderer that fails to start (GPU disabled, too many contexts) must never take the page down with it. */
class GLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('3D scene disabled:', e instanceof Error ? e.message : e); }
  render() { return this.state.failed ? null : this.props.children; }
}

export function Canvas({ children, phoneDpr = 1.6, ...props }: ComponentProps<typeof R3FCanvas> & { phoneDpr?: number }) {
  const visible = useContext(SceneVisible);
  const ok = useWebGL();
  if (!ok) return null;   // no WebGL: the section keeps its layout, just without the 3D layer
  // phones: scenes cap at 1.6x pixels without MSAA (1x looked blurry). Phone screens are 2-3x dense, so the default
  // settings meant 4-9x the pixel work; this is the single biggest win for smooth scrolling on mobile
  if (PHONE) {
    props = { ...props, dpr: [1, phoneDpr] };
    if (props.gl && typeof props.gl === 'object' && !('domElement' in props.gl)) props.gl = { ...props.gl, antialias: false, powerPreference: 'high-performance' };
    else if (!props.gl) props.gl = { antialias: false, alpha: true };
  }
  return (
    <GLBoundary><R3FCanvas {...props}>
      <LoopControl visible={visible} mode={props.frameloop ?? 'always'} />
      {children}
    </R3FCanvas></GLBoundary>
  );
}

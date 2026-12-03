'use client';
import { createContext, useContext, useEffect, type ComponentProps } from 'react';
import { Canvas as R3FCanvas, useThree } from '@react-three/fiber';

/** Set by <Lazy>: false while the section is off-screen. Scenes outside a Lazy are always live. */
export const SceneVisible = createContext(true);

/** Switches the render loop off while hidden, and restarts it on return
 *  (R3F does not resume by itself when going from 'never' back to 'always'). */
function LoopControl({ visible, mode }: { visible: boolean; mode: 'always' | 'demand' | 'never' }) {
  const setFrameloop = useThree(s => s.setFrameloop), invalidate = useThree(s => s.invalidate);
  useEffect(() => { setFrameloop(visible ? mode : 'never'); if (visible) invalidate(); }, [visible, mode, setFrameloop, invalidate]);
  return null;
}

/** Drop-in for R3F's Canvas: the scene stays loaded but stops rendering while off-screen,
 *  so returning to it is instant and hidden sections cost nothing per frame. */
export function Canvas({ children, ...props }: ComponentProps<typeof R3FCanvas>) {
  const visible = useContext(SceneVisible);
  return (
    <R3FCanvas {...props}>
      <LoopControl visible={visible} mode={props.frameloop ?? 'always'} />
      {children}
    </R3FCanvas>
  );
}

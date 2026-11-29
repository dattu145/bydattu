/** Shared, frame-loop friendly theme state (no React re-renders). 0 = ink, 1 = bone. */
type ThemeState = { target: number; mix: number; velocity: number };
// One shared instance even if bundlers duplicate this module across chunks.
const g = globalThis as unknown as { __bydattuTheme?: ThemeState };
export const theme: ThemeState = (g.__bydattuTheme ??= { target: 0, mix: 0, velocity: 0 });

export const PALETTE = { ink: '#0b0b0c', bone: '#f4f5f7', signal: '#0b0b0c', stone: '#f4f5f7', char: '#0f0f11' } as const;

export const FINISHES = ['Obsidian', 'Bone', 'Holo', 'Wire'] as const;
export const BREAKS = ['Shatter', 'Blueprint', 'Ash'] as const;

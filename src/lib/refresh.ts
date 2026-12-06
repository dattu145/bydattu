'use client';
/* One page refresh for any burst of realtime pings: the Live dot and the Bell can both hear the same
   event (p-<id> and studio-all), and one action can send several. They all share this single timer. */
let timer: ReturnType<typeof setTimeout> | undefined;
let last = 0;

export function scheduleRefresh(refresh: () => void, wait = 350) {
  clearTimeout(timer);
  timer = setTimeout(() => { last = Date.now(); refresh(); }, wait);
}

/** time since the page last refreshed from a ping (used to skip needless refreshes) */
export const sinceRefresh = () => Date.now() - last;

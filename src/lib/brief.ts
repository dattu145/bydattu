/* The project brief: one question per screen, mostly taps. Shared by the portal (form) and the studio (read-out). */

export type BriefData = Record<string, string | string[]>;
type Q =
  | { key: string; type: 'text'; label: string; placeholder?: string; long?: boolean }
  | { key: string; type: 'chips'; label: string; options: string[]; multi?: boolean; other?: boolean }
  | { key: string; type: 'cards'; label: string; options: { v: string; hint: string; look: string }[]; max: number }
  | { key: string; type: 'palette'; label: string }
  | { key: string; type: 'files'; label: string }
  | { key: string; type: 'have'; label: string; things: string[] };

export type Step = { id: string; title: string; sub: string; qs: Q[] };

export const BRIEF: Step[] = [
  { id: 'about', title: 'Tell me about you', sub: 'A couple of lines is plenty.', qs: [
    { key: 'name', type: 'text', label: 'Business or project name', placeholder: 'e.g. Studio Aura' },
    { key: 'about', type: 'text', label: 'What do you do?', placeholder: 'We make handmade candles and sell them across India…', long: true },
  ] },
  { id: 'goal', title: 'What should the website do?', sub: 'Pick everything that matters.', qs: [
    { key: 'goal', type: 'chips', multi: true, other: true, label: 'Main goals', options: ['Get enquiries', 'Sell products', 'Show my work', 'Take bookings', 'Build trust', 'Share information'] },
    { key: 'audience', type: 'text', label: 'Who will visit it?', placeholder: 'e.g. young couples planning weddings in Hyderabad' },
  ] },
  { id: 'pages', title: 'Which pages do you need?', sub: 'Not sure? Leave it, we’ll decide together.', qs: [
    { key: 'pages', type: 'chips', multi: true, other: true, label: 'Pages', options: ['Home', 'About', 'Services', 'Work / Portfolio', 'Pricing', 'Blog', 'Contact', 'Shop', 'FAQ', 'Careers'] },
  ] },
  { id: 'style', title: 'Pick a vibe', sub: 'Choose up to two.', qs: [
    { key: 'style', type: 'cards', max: 2, label: 'Style', options: [
      { v: 'Minimal & clean', hint: 'Lots of space, calm', look: 'bg-white text-[#141414] font-light' },
      { v: 'Bold & loud', hint: 'Big type, strong colour', look: 'bg-[#141414] text-[#f5e663] font-black uppercase' },
      { v: 'Elegant & premium', hint: 'Refined, luxurious', look: 'bg-[#1d1a16] text-[#d9c49a] font-serif italic' },
      { v: 'Warm & friendly', hint: 'Soft, approachable', look: 'bg-[#f6e3d3] text-[#7a3e1d] font-medium' },
      { v: 'Techy & modern', hint: 'Sharp, futuristic', look: 'bg-[#0d1530] text-[#7cc4ff] font-mono' },
      { v: 'Playful & colourful', hint: 'Fun, energetic', look: 'bg-[#ff7ab6] text-[#1b1b6b] font-bold' },
    ] },
  ] },
  { id: 'colors', title: 'Colours', sub: 'Tap a palette, or tell me your brand colours.', qs: [
    { key: 'palette', type: 'palette', label: 'Palette' },
    { key: 'colors', type: 'text', label: 'Brand colours (optional)', placeholder: 'e.g. deep green and gold, or #1f4d3a' },
  ] },
  { id: 'refs', title: 'Websites you like', sub: 'Links or screenshots. Anything that feels right.', qs: [
    { key: 'refs', type: 'text', long: true, label: 'Links (one per line)', placeholder: 'https://…' },
    { key: 'files', type: 'files', label: 'Screenshots or images' },
    { key: 'likes', type: 'text', label: 'What do you like about them?', placeholder: 'The big photos, the simple menu…' },
  ] },
  { id: 'content', title: 'What do you already have?', sub: 'No problem if it’s nothing yet.', qs: [
    { key: 'have', type: 'have', label: 'Content', things: ['Logo', 'Text', 'Photos', 'Domain'] },
  ] },
  { id: 'timing', title: 'Last bit', sub: 'Then you’re done.', qs: [
    { key: 'when', type: 'chips', label: 'When do you need it?', options: ['As soon as possible', 'In 2–4 weeks', 'In 1–2 months', 'Flexible'] },
    { key: 'extra', type: 'text', long: true, label: 'Anything else I should know?', placeholder: 'Optional' },
  ] },
];

export const PALETTES: { name: string; c: string[] }[] = [
  { name: 'Ink & paper', c: ['#141414', '#f3f1ec', '#5377b6'] },
  { name: 'Forest', c: ['#1f4d3a', '#e9e4d4', '#c9a14a'] },
  { name: 'Sunset', c: ['#ff6b4a', '#ffd5a8', '#2b1d3a'] },
  { name: 'Ocean', c: ['#0b3c5d', '#d9eef7', '#2bb3c0'] },
  { name: 'Blush', c: ['#f4d6d6', '#8a3b55', '#fffaf5'] },
  { name: 'Midnight', c: ['#0d0f1a', '#6c5ce7', '#e8e8f0'] },
];

export const HAVE = ['I have it', 'Need help'];

/** keys the server accepts */
export const BRIEF_KEYS = BRIEF.flatMap(s => s.qs.map(q => q.key)).concat(['goal_other', 'pages_other']);

/** label lookup for the studio read-out */
export const BRIEF_LABELS: Record<string, string> = Object.fromEntries(BRIEF.flatMap(s => s.qs.map(q => [q.key, q.label])));

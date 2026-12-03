export const SITE = {
  name: 'bydattu',
  person: 'Datta Vignesh',
  role: 'Creative Developer & Digital Craftsman',
  domain: 'bydattu.com',
  email: 'hello@bydattu.com',
  location: 'Available worldwide',
  tagline: 'I build websites that feel like objects — tactile, cinematic, alive.',
  /** Hero dashboard: EDIT these to match reality before launch. */
  status: { open: true, label: 'Taking new projects', next: 'Next start: January 2027' },
  timezone: 'Asia/Kolkata',
  reply: 'Replies within 24h',
  socials: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'LinkedIn', href: 'https://linkedin.com/' },
    { label: 'Instagram', href: 'https://instagram.com/' },
  ],
};

export const NAV = [
  { href: '/work', label: 'Work' },
  { href: '/services', label: 'Capabilities' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Journal' },
  { href: '/contact', label: 'Contact' },
];

export type Project = {
  slug: string;
  title: string;
  client: string;
  year: string;
  tags: string[];
  summary: string;
  body: string[];
  /** image + matching depth map in /public/images (see image-prompts.html) */
  image: string;
  depth: string;
  accent: string;
  url?: string;
};

// Replace these with your real projects — every page reads from this list.
export const PROJECTS: Project[] = [
  {
    slug: 'aurora-voice', title: 'Aurora Voice', client: 'AI Receptionist Platform', year: '2026',
    tags: ['AI', 'Next.js', 'Realtime'],
    summary: 'A voice agent that answers, books and follows up — wrapped in an interface that breathes with the caller.',
    body: ['Designed and built an AI voice receptionist with a live waveform UI rendered in GLSL.', 'Calendar, CRM and SMS integrations ship in one onboarding flow.'],
    image: '/images/project-aurora-voice.jpg', depth: '/images/project-aurora-voice-depth.png', accent: '#2997ff',
  },
  {
    slug: 'nocturne-store', title: 'Nocturne', client: 'Shopify Fragrance House', year: '2026',
    tags: ['Shopify', 'WebGL', 'Commerce'],
    summary: 'A headless storefront where every bottle is a 3D object you can turn in your hand.',
    body: ['Headless Shopify with a custom R3F product viewer and refraction shaders.', 'Conversion up after launch thanks to a faster, more tactile checkout path.'],
    image: '/images/project-nocturne.jpg', depth: '/images/project-nocturne-depth.png', accent: '#2997ff',
  },
  {
    slug: 'atlas-ops', title: 'Atlas Ops', client: 'Logistics SaaS', year: '2025',
    tags: ['Software', 'Dashboards', 'TypeScript'],
    summary: 'An operations cockpit that turns ten spreadsheets into one calm, live surface.',
    body: ['Full-stack TypeScript product with realtime fleet maps and role-based workflows.'],
    image: '/images/project-atlas.jpg', depth: '/images/project-atlas-depth.png', accent: '#2997ff',
  },
  {
    slug: 'meridian-studio', title: 'Meridian', client: 'Architecture Studio', year: '2025',
    tags: ['Website', 'Parallax', 'Motion'],
    summary: 'A portfolio for architects built from depth maps — the photographs open up as you move.',
    body: ['Depth-map parallax on every hero, scroll-scrubbed camera moves, sub-second loads.'],
    image: '/images/project-meridian.jpg', depth: '/images/project-meridian-depth.png', accent: '#2997ff',
  },
];

export const SERVICES = [
  { n: '01', title: 'Immersive Websites', text: 'Marketing sites and portfolios with WebGL, shaders and scroll-driven storytelling — still fast, still accessible.', tags: ['Next.js', 'Three.js', 'GLSL'] },
  { n: '02', title: 'Commerce', text: 'Shopify and headless storefronts with 3D product viewers and checkout flows that convert.', tags: ['Shopify', 'Hydrogen', 'R3F'] },
  { n: '03', title: 'Software & Products', text: 'Dashboards, internal tools and SaaS products, designed and engineered end to end.', tags: ['TypeScript', 'Postgres', 'APIs'] },
  { n: '04', title: 'AI Systems', text: 'Voice receptionists, chat agents and automations that plug into the tools you already use.', tags: ['LLMs', 'Voice', 'Automation'] },
  { n: '05', title: 'Creative Development', text: 'Prototypes, interactive installations and one-off experiments for brands that want to be remembered.', tags: ['Shaders', 'Simulation', 'Blender'] },
];

/**
 * Sketchfab models (CC BY: attribution is shown in the footer).
 * Download each as glTF Binary (.glb) and save to /public/models/<file>.
 */
export const MODELS = {
  mac: { file: '/models/macintosh.glb', title: 'Macintosh 128K', author: 'Connor Wassall', url: 'https://sketchfab.com/3d-models/macintosh-128k-c79a2a52d85a4c359c1944f6c638cf11' },
  hand: { file: '/models/hand.glb', title: 'Hand', author: 'hotboom', url: 'https://sketchfab.com/3d-models/hand-793cce8e3ffa4aa393f6ad0143ddffd9' },
  phone: { file: '/models/phone.glb', title: 'Stylized Smart Phone', author: 'Other.Dimension', url: 'https://sketchfab.com/3d-models/stylized-smart-phone-99ab173c6c864f35bd15496f710bdfa5' },
  bag: { file: '/models/bag.glb', title: 'Designer Shopping Bag', author: 'DesignerKhi', url: 'https://sketchfab.com/3d-models/designer-shopping-bag-20f0356e4ff148d687fd7574cc441664' },
  keycap: { file: '/models/keycap.glb', title: 'Keycap', author: 'ssmilerok', url: 'https://sketchfab.com/3d-models/keycap-8624b8b2f9144e4e937ae262cc4b62cd' },
  handheld: { file: '/models/handheld.glb', title: 'Retro Gaming Handheld', author: 'alfking49', url: 'https://sketchfab.com/3d-models/retro-gaming-handheld-pocket-go-v1-e8eb84e323194acfab4cdc6f2402a4e6' },
  chip: { file: '/models/chip.glb', title: 'Microchip - Prototype (restyled)', author: 're1monsen', url: 'https://sketchfab.com/3d-models/7d00abe914664a17b4bf18c6e851e7eb' },
  crane: { file: '/models/crane.glb', title: '3D Origami crane', author: 'juang3d', url: 'https://sketchfab.com/3d-models/38fe6bfec0664af3b7660b2d18cfaf94' },
  laptop: { file: '/models/laptop.glb', title: 'CyberPunk Laptop Concept Design', author: 'berkgedik', url: 'https://sketchfab.com/3d-models/fddc4e68cc6c498b88b19af1a05bd420' },
} as const;

/** PLACEHOLDER numbers: replace with your real figures before showing clients. */
export const STATS = [
  { value: 40, suffix: '+', label: 'Projects shipped' },
  { value: 12, suffix: '', label: 'Countries served' },
  { value: 98, suffix: '', label: 'Avg. Lighthouse score' },
  { value: 5, suffix: ' yrs', label: 'Building for the web' },
];

/** Images for the home page (see image-prompts.html). Missing files fall back to a designed placeholder. */
export const HOME_IMAGES = {
  intro: [
    { image: '/images/home-intro-1.jpg', depth: '/images/home-intro-1-depth.png' },
    { image: '/images/home-intro-2.jpg', depth: '/images/home-intro-2-depth.png' },
    { image: '/images/home-intro-3.jpg', depth: '/images/home-intro-3-depth.png' },
  ],
  capabilities: ['/images/cap-websites.jpg', '/images/cap-commerce.jpg', '/images/cap-software.jpg', '/images/cap-ai.jpg', '/images/cap-creative.jpg'],
  quote: '/images/home-quote.jpg',
};

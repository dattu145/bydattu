/** Shared look for every WebGL section: warm paper with a blue engraving screen, as in the hero blob.
 *  Each shader keeps its own motion and forms; only its final colour runs through inkTheme().
 *  src: the shader's own colour. lightOnDark: 1 if the shader was drawn as bright shapes on black
 *  (bright = ink), 0 if dark shapes on light (dark = ink). */
export const INK_THEME = /* glsl */ `
  vec3 inkTheme(vec3 src, vec2 g, float lightOnDark){
    float L = clamp(dot(src, vec3(.3, .59, .11)), 0., 1.);
    float I = lightOnDark > .5 ? L : 1. - L;
    I = clamp(pow(I, .8) * 1.15, 0., 1.);
    float lines = abs(fract((g.x * .7 + g.y * .7) / 6.) - .5) * 2.;           // same diagonal pitch as the blob
    float cover = smoothstep(lines - .25, lines + .25, I);
    vec3 paper = vec3(.953, .945, .925) - fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453) * .018;
    vec3 inkc = mix(vec3(.33, .47, .71), vec3(.12, .19, .36), smoothstep(.45, 1., I));
    vec3 c = mix(paper, inkc, cover * .9);
    return c;
  }
`;

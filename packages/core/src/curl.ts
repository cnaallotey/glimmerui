import { cssColor } from "./color";
import { createImageEffect, type ImageEffectBaseOptions, type ImageEffectController } from "./imageEffect";
import { coverChunk } from "./shaders";

export interface PageCurlOptions extends ImageEffectBaseOptions {
  /** Image or video under the page. Without one, the background color shows. */
  underSrc?: string;
  /** Color of the back of the page, as any CSS color. */
  paper?: string;
  /** Color under the page when there's no underSrc, as any CSS color. */
  background?: string;
  /** How far the corner is turned up at rest, in CSS pixels. 0 lies flat. */
  corner?: number;
  /** Radius of the curl, in CSS pixels. */
  curl?: number;
}

export type PageCurlController = ImageEffectController<PageCurlOptions>;

// A page whose bottom right corner curls up after the pointer. The page wraps
// around an imaginary cylinder that rolls in from the corner: for each pixel,
// u is its distance ahead of that cylinder (positive: not reached yet). Paper
// on the near side of the cylinder shows its front, paper on the far side and
// folded over past it shows its back.
const fragment = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uTex2;
uniform float uImgAspect;
uniform float uImgAspect2;
uniform float uLoaded;
uniform float uLoaded2;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uPaper;
uniform vec3 uBg;
uniform float uCorner;
uniform float uCurl;
varying vec2 vUv;
${coverChunk}
const float PI = 3.14159265;
vec3 page(vec2 px) {
  return mix(vec3(0.04, 0.04, 0.06), texture2D(uTex, coverUv(px / uRes, uRes.x / uRes.y, uImgAspect)).rgb, uLoaded);
}
float within(vec2 px) {
  vec2 q = min(px, uRes - px);
  return smoothstep(-0.6, 0.6, min(q.x, q.y));
}
void main() {
  vec2 px = vUv * uRes;
  vec2 corner = vec2(uRes.x, 0.0);

  // Where the corner is being held: just turned up at rest, under the pointer
  // on hover.
  vec2 rest = vec2(-uCorner, uCorner * 1.1);
  vec2 held = mix(rest, uPointer * uRes - corner, uHover);
  // Always up and to the left, so the page never turns inside out.
  held = vec2(min(held.x, -1.0), max(held.y, 1.0));
  float reach = length(held);
  vec2 dir = held / reach;
  float r = min(uCurl, reach * 0.22);
  // Where the roll touches the page, so that the corner ends up where it's held.
  float line = (reach + PI * r) * 0.5;
  float along = dot(px - corner, dir);
  float u = along - line;

  // Where on the page the paper overhead comes from: around the far side of
  // the roll, then folded over past it.
  float a = asin(clamp(-u / r, 0.0, 1.0));
  float over = u < 0.0 ? r * (PI - a) : PI * r + u;
  vec2 flap = px - dir * (u + over);
  // Its shadow falls around it, softer the farther out.
  float outside = length(max(-min(flap, uRes - flap), 0.0));
  float shadow = 1.0 - 0.36 * exp(-outside / (r * 0.8 + 4.0)) * smoothstep(0.0, 30.0, reach);

  vec3 col;
  if (u >= 0.0) {
    col = page(px) * shadow;
  } else {
    col = mix(uBg, texture2D(uTex2, coverUv(vUv, uRes.x / uRes.y, uImgAspect2)).rgb, uLoaded2);
    // Shadow on whatever is under the page, deepest beside the roll.
    col *= 1.0 - 0.5 * exp(min(u + r, 0.0) / (r * 1.6 + 6.0));
    if (u > -r) {
      // Near side of the roll: the front, turning away from the light.
      vec2 paper = px + dir * (-u - r * a);
      col = mix(col, page(paper) * mix(1.0, 0.62, a / (PI * 0.5)) * shadow, within(paper));
    }
  }
  if (u > -r) {
    // The picture shows through the back faintly.
    vec3 back = mix(uPaper, page(flap), 0.12);
    float bend = u < 0.0 ? -u / r : 0.0;
    back *= mix(0.94, 0.66, bend * bend);
    back += 0.12 * exp(-abs(u + r * 0.35) / (r * 0.3 + 1.0));
    col = mix(col, back, within(flap));
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function createPageCurl(container: HTMLElement, options: PageCurlOptions): PageCurlController {
  return createImageEffect(container, options, {
    fragment,
    resolve: (o) => ({
      paper: o.paper ?? "#f4f1ea",
      background: o.background ?? "#1b1a22",
      corner: Math.max(0, o.corner ?? 56),
      curl: Math.max(2, o.curl ?? 34),
    }),
    uniforms: (r) => ({
      uPaper: cssColor(r.paper),
      uBg: cssColor(r.background),
      uCorner: r.corner,
      uCurl: r.curl,
    }),
    second: (o) => o.underSrc,
    pointerSpring: { type: "spring", stiffness: 160, damping: 24 },
    hoverTransition: { type: "spring", stiffness: 90, damping: 17 },
  });
}

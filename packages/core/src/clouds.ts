import { createBackground, type BackgroundController } from "./background";
import { cssColor } from "./color";
import { noiseChunk } from "./shaders";

export interface CloudsOptions {
  /** Color of the sky at the top, as any CSS color. */
  sky?: string;
  /** Color of the sky at the bottom, as any CSS color. */
  horizon?: string;
  /** Color of the sunlit side of the clouds, as any CSS color. */
  color?: string;
  /** How much of the sky is covered, from 0 (clear) to 1 (overcast). */
  cover?: number;
  /** How fast the clouds drift. 1 is the default speed. */
  speed?: number;
}

export type CloudsController = BackgroundController<CloudsOptions>;

// Clouds: fractal noise, bent by more noise so it billows, cut off where the
// sky is clear. Each point is lit by how much thinner the cloud gets toward the
// sun, at the upper left. The pointer pushes a gap through them.
const fragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec3 uColor;
uniform float uCover;
varying vec2 vUv;
${noiseChunk}
float billow(vec2 p, float t) {
  vec2 bend = vec2(noise(p * 0.9 + t * 0.3), noise(p * 0.9 - t * 0.2 + 5.2)) - 0.5;
  return fbm(p + bend * 1.1);
}
void main() {
  float ca = uRes.x / uRes.y;
  float t = uTime * 0.12;
  vec2 q = vec2(vUv.x * ca, vUv.y);
  vec2 d = q - vec2(uPointer.x * ca, uPointer.y);
  float gap = exp(-dot(d, d) * 9.0) * uHover;
  // Wider than tall, like clouds seen from the side.
  vec2 p = q * vec2(2.1, 3.1) + vec2(-t, t * 0.1);
  p += d * gap * 1.6;

  float here = billow(p, t);
  float sunward = billow(p + vec2(-0.16, 0.24), t);
  float edge = mix(0.78, 0.24, uCover);
  float cloud = smoothstep(edge, edge + 0.24, here) * (1.0 - 0.85 * gap);
  float lit = clamp(0.62 + (here - sunward) * 2.4, 0.0, 1.0);

  vec3 sky = mix(uHorizon, uSky, smoothstep(0.0, 1.0, vUv.y));
  vec3 shade = mix(uColor, uSky, 0.42) * 0.86;
  vec3 col = mix(sky, mix(shade, uColor, lit), cloud);
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function createClouds(container: HTMLElement, options: CloudsOptions = {}): CloudsController {
  return createBackground(container, options, {
    fragment,
    resolve: (o) => ({
      sky: o.sky ?? "#3f8fd6",
      horizon: o.horizon ?? "#cfe6f5",
      color: o.color ?? "#ffffff",
      cover: Math.min(1, Math.max(0, o.cover ?? 0.5)),
      speed: o.speed ?? 1,
    }),
    uniforms: (r) => ({
      uSky: cssColor(r.sky),
      uHorizon: cssColor(r.horizon),
      uColor: cssColor(r.color),
      uCover: r.cover,
    }),
    fallback: (r) => `linear-gradient(to top, ${r.horizon}, ${r.sky})`,
    speed: (r) => r.speed,
    pointerSpring: { type: "spring", stiffness: 60, damping: 16 },
    hoverTransition: { duration: 0.8, ease: "easeOut" },
  });
}

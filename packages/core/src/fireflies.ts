import { createBackground, type BackgroundController } from "./background";
import { cssColor } from "./color";
import { noiseChunk } from "./shaders";

export interface FirefliesOptions {
  /** Color of the fireflies, as any CSS color. */
  color?: string;
  /** Color of the night, as any CSS color. */
  background?: string;
  /** How many there are. 1 is the default; 2 is twice as dense. */
  density?: number;
  /** Size of each one's body, in CSS pixels. */
  size?: number;
  /** How fast they wander and blink. 1 is the default speed. */
  speed?: number;
}

export type FirefliesController = BackgroundController<FirefliesOptions>;

// Fireflies: three layers of square cells, each cell home to one firefly that
// wanders around it and blinks in its own rhythm. Farther layers are smaller
// and dimmer. Those near the pointer drift toward it.
const fragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uColor;
uniform vec3 uBg;
uniform float uDensity;
uniform float uSize;
varying vec2 vUv;
${noiseChunk}
void main() {
  vec2 px = vUv * uRes;
  vec2 pointer = uPointer * uRes;
  float light = 0.0;
  float core = 0.0;
  for (int layer = 0; layer < 3; layer++) {
    float l = float(layer);
    float cell = (74.0 + 30.0 * l) / sqrt(uDensity);
    float size = uSize * (1.0 - 0.24 * l);
    vec2 home = floor(px / cell);
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 id = gridPoint(home + vec2(float(x), float(y)));
        vec2 rnd = hash2(id + l * 37.0 + 3.0);
        vec2 at = (id + 0.5) * cell;
        float t = uTime * (0.25 + 0.45 * rnd.x);
        at += cell * 0.24 * vec2(sin(t + rnd.y * 40.0), cos(t * 1.31 + rnd.x * 40.0));
        at += cell * 0.12 * vec2(sin(t * 3.1 + rnd.x * 70.0), sin(t * 2.7 + rnd.y * 70.0));
        // Drawn to the pointer, but never out of the neighborhood.
        vec2 pull = pointer - at;
        float far = length(pull);
        at += pull / max(far, 1.0) * min(far * 0.5, cell * 0.42) * exp(-far * far / 24000.0) * uHover;

        float blink = 0.5 + 0.5 * sin(uTime * (0.7 + rnd.y) + rnd.x * 50.0);
        blink *= blink * blink;
        float d = distance(px, at);
        float shown = blink * (1.0 - 0.26 * l) * step(rnd.x * rnd.y, 0.55);
        core += shown * exp(-d * d / (size * size));
        light += shown * exp(-d / (size * 4.6));
      }
    }
  }
  vec3 col = uBg + uColor * light * 0.62 + mix(uColor, vec3(1.0), 0.6) * core;
  // A faint glow where the pointer gathers them.
  vec2 d = (px - pointer) / 170.0;
  col += uColor * exp(-dot(d, d)) * uHover * 0.06;
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.012;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function createFireflies(
  container: HTMLElement,
  options: FirefliesOptions = {}
): FirefliesController {
  return createBackground(container, options, {
    fragment,
    resolve: (o) => ({
      color: o.color ?? "#e8f27a",
      background: o.background ?? "#0a1410",
      density: Math.min(4, Math.max(0.1, o.density ?? 1)),
      size: Math.max(0.5, o.size ?? 2.5),
      speed: o.speed ?? 1,
    }),
    uniforms: (r) => ({
      uColor: cssColor(r.color),
      uBg: cssColor(r.background),
      uDensity: r.density,
      uSize: r.size,
    }),
    fallback: (r) =>
      `radial-gradient(circle at 25% 35%, ${r.color} 1px, transparent 3px), radial-gradient(circle at 70% 60%, ${r.color} 1px, transparent 3px), ${r.background}`,
    speed: (r) => r.speed,
    pointerSpring: { type: "spring", stiffness: 70, damping: 18 },
    hoverTransition: { duration: 0.9, ease: "easeOut" },
  });
}

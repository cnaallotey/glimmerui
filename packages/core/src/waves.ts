import { createBackground, type BackgroundController } from "./background";
import { cssColor } from "./color";
import { noiseChunk } from "./shaders";

export interface WavesOptions {
  /** Three CSS colors: the farthest wave, the middle, and the nearest. */
  colors?: [string, string, string];
  /** Color above the waves, as any CSS color. */
  background?: string;
  /** How far up the element the waves reach, from 0 to 1. */
  height?: number;
  /** How tall the swell is. 1 is the default. */
  swell?: number;
  /** How fast the waves roll. 1 is the default speed. */
  speed?: number;
}

export type WavesController = BackgroundController<WavesOptions>;

// Five layers of rolling waves, like cut paper, from the farthest at the top to
// the nearest at the bottom. Each crest is a sum of sines that moves at its own
// pace. Nearer waves are bigger and faster, and the pointer lifts a swell.
const fragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform vec2 uRes;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform vec3 uBg;
uniform float uHeight;
uniform float uSwell;
varying vec2 vUv;
${noiseChunk}
void main() {
  // Waves keep their shape in CSS pixels, so a wide element shows more of them.
  float x = vUv.x * uRes.x / 520.0;
  float dx = (vUv.x - uPointer.x) * uRes.x / 190.0;
  float lift = exp(-dx * dx) * uHover;
  float soft = 1.2 / uRes.y;

  vec3 col = uBg;
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    float k = f / 4.0;
    float t = uTime * (0.35 + 0.4 * k) * (mod(f, 2.0) < 0.5 ? 1.0 : -1.0);
    float size = (0.028 + 0.02 * k) * uSwell;
    float crest = uHeight * (1.0 - k * 0.72)
      + size * sin(x * (5.2 - 1.8 * k) + t * 1.7 + f * 1.9)
      + size * 0.55 * sin(x * (9.4 - 3.0 * k) - t * 1.1 + f * 4.3)
      + size * 0.3 * sin(x * 17.0 + t * 2.1 + f * 2.7)
      + lift * 0.075 * (0.4 + k);
    float below = crest - vUv.y;
    float inside = smoothstep(-soft, soft, below);
    vec3 wave = k < 0.5 ? mix(uC1, uC2, k * 2.0) : mix(uC2, uC3, k * 2.0 - 1.0);
    // Light on the crest, and a shadow on the wave behind it.
    wave += 0.1 * exp(-max(below, 0.0) * uRes.y / 26.0);
    col *= 1.0 - 0.16 * exp(-max(-below, 0.0) * uRes.y / 16.0) * (1.0 - inside);
    col = mix(col, wave, inside);
  }
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.01;
  gl_FragColor = vec4(col, 1.0);
}
`;

const DEFAULT_COLORS: [string, string, string] = ["#8fd3e8", "#2f7fb5", "#0b2a4a"];

export function createWaves(container: HTMLElement, options: WavesOptions = {}): WavesController {
  return createBackground(container, options, {
    fragment,
    resolve: (o) => ({
      colors: o.colors ?? DEFAULT_COLORS,
      background: o.background ?? "#f3ead8",
      height: Math.min(1, Math.max(0, o.height ?? 0.62)),
      swell: Math.max(0, o.swell ?? 1),
      speed: o.speed ?? 1,
    }),
    uniforms: (r) => ({
      uC1: cssColor(r.colors[0]),
      uC2: cssColor(r.colors[1]),
      uC3: cssColor(r.colors[2]),
      uBg: cssColor(r.background),
      uHeight: r.height,
      uSwell: r.swell,
    }),
    fallback: (r) => {
      const top = r.height * 100;
      return `linear-gradient(to top, ${r.colors[2]}, ${r.colors[1]} ${top * 0.5}%, ${r.colors[0]} ${top}%, ${r.background} ${top}%)`;
    },
    speed: (r) => r.speed,
    pointerSpring: { type: "spring", stiffness: 60, damping: 13 },
    hoverTransition: { type: "spring", stiffness: 60, damping: 12 },
  });
}

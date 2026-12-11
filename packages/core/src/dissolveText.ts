import { Mesh, Program, Texture, Triangle } from "ogl";
import { animate, motionValue } from "motion";
import { cssColor } from "./color";
import { recoverable } from "./recover";
import { playProgress, trackScroll } from "./scroll";
import { gradientVertex, noiseChunk } from "./shaders";
import { bindValue, createStage, disposeResources, supportsWebGL } from "./stage";
import { createTextMask } from "./textMask";

export interface DissolveTextOptions {
  /** The text to draw. Use "\n" for line breaks; lines don't wrap. */
  text: string;
  /** Color of the text, as any CSS color. Defaults to the color around it. */
  color?: string;
  /** Color of the edge while it dissolves, as any CSS color. */
  glow?: string;
  /** How long the text takes to appear, in seconds. */
  duration?: number;
  /** Appear as the text scrolls through the screen, instead of once on its own. */
  scroll?: boolean;
  /** Set it yourself, from 0 (gone) to 1 (all there). Replaces scroll. */
  progress?: number;
}

export interface DissolveTextController {
  /**
   * Apply new options in place. A new text dissolves in again.
   */
  update(options: DissolveTextOptions): void;
  destroy(): void;
}

// The letters appear through noise, in a sweep from left to right, with a
// glowing edge that burns a little past them.
const fragment = /* glsl */ `
precision highp float;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform float uProgress;
uniform vec3 uColor;
uniform vec3 uGlow;
varying vec2 vUv;
${noiseChunk}
void main() {
  float mask = texture2D(uMask, vUv).r;
  if (mask <= 0.0) discard;
  vec2 px = vUv * uRes;
  // Noise sized to the letters, so it eats through each of them.
  float n = fbm(px / max(uRes.y * 0.16, 7.0));
  float when = mix(vUv.x, n, 0.62);
  float edge = mix(-0.12, 1.05, uProgress);
  float shown = 1.0 - smoothstep(edge, edge + 0.035, when);
  float burn = (1.0 - smoothstep(edge - 0.09, edge + 0.06, when)) - smoothstep(0.0, 0.12, edge - when);
  burn = clamp(burn, 0.0, 1.0) * step(uProgress, 0.999);
  vec3 col = mix(uColor, uGlow, burn);
  gl_FragColor = vec4(col, mask * max(shown, burn * 0.8));
}
`;

/**
 * Text that dissolves into view the first time it's on screen. Like
 * createShaderText, it draws over `textElement`, whose real (transparent) text
 * stays selectable and readable by screen readers.
 */
export function createDissolveText(
  container: HTMLElement,
  options: DissolveTextOptions,
  textElement?: HTMLElement
): DissolveTextController {
  return recoverable(options, (o) => buildDissolveText(container, o, textElement));
}

function buildDissolveText(
  container: HTMLElement,
  options: DissolveTextOptions,
  textElement?: HTMLElement
): DissolveTextController {
  const DEFAULT_GLOW = "#f9b44c";
  let current = options;

  // Fallback: the real text, plainly shown.
  if (!supportsWebGL()) {
    const paint = () => {
      if (textElement) textElement.style.color = current.color ?? "inherit";
    };
    paint();
    return {
      update(next) {
        current = next;
        paint();
      },
      destroy() {
        if (textElement) textElement.style.color = "transparent";
      },
    };
  }

  let program!: Program;
  let mesh!: Mesh;
  let texture!: Texture;
  let size = { w: 1, h: 1, scale: 1 };
  let playing: { stop(): void } | undefined;
  let stopScroll: (() => void) | undefined;
  let played = false;
  let seen = false;
  const mask = createTextMask(container, textElement);

  const drawMask = () => {
    texture.image = mask.draw(current.text, size);
    texture.needsUpdate = true;
  };

  const stage = createStage(container, {
    onResize(w, h, scale) {
      size = { w, h, scale };
      program.uniforms.uRes.value = [w, h];
      drawMask();
    },
    onFrame() {
      stage.renderer.render({ scene: mesh });
    },
  });
  const gl = stage.gl;

  texture = new Texture(gl, { generateMipmaps: false });
  program = new Program(gl, {
    vertex: gradientVertex,
    fragment,
    uniforms: {
      uMask: { value: texture },
      uRes: { value: [1, 1] },
      uProgress: { value: 0 },
      uColor: { value: cssColor(options.color ?? "currentColor") },
      uGlow: { value: cssColor(options.glow ?? DEFAULT_GLOW) },
    },
  });
  stage.watchColors(program.uniforms);
  const geometry = new Triangle(gl);
  mesh = new Mesh(gl, { geometry, program });

  const progress = motionValue(0);
  bindValue(stage, progress, (v) => (program.uniforms.uProgress.value = v));

  const set = (value: number) => {
    playing?.stop();
    playing = undefined;
    progress.set(Math.min(1, Math.max(0, value)));
  };
  const play = () => {
    played = true;
    if (stage.reduceMotion) {
      set(1);
      return;
    }
    set(0);
    playing = animate(progress, 1, { duration: Math.max(0, current.duration ?? 1.4), ease: "easeInOut" });
  };

  /** Follows whichever of progress, scroll or its own timing is in charge. */
  const apply = () => {
    const scrolling = !!current.scroll && current.progress === undefined;
    if (!scrolling) {
      stopScroll?.();
      stopScroll = undefined;
    }
    if (current.progress !== undefined) set(current.progress);
    else if (scrolling) stopScroll ??= trackScroll(container, (p) => set(playProgress(p)));
    else if (seen && !played) play();
  };

  stage.start();

  const observer = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      observer.disconnect();
      seen = true;
      apply();
    },
    // Wait until it's properly on screen.
    { threshold: 0.35 }
  );
  observer.observe(container);
  apply();

  // Web fonts may arrive after the first draw; redraw once they have.
  let destroyed = false;
  document.fonts?.ready.then(() => {
    if (destroyed) return;
    drawMask();
    stage.invalidate();
  });

  return {
    update(next) {
      const textChanged = next.text !== current.text;
      current = next;
      program.uniforms.uColor.value = cssColor(next.color ?? "currentColor");
      program.uniforms.uGlow.value = cssColor(next.glow ?? DEFAULT_GLOW);
      if (textChanged) {
        drawMask();
        played = false;
      }
      apply();
      stage.invalidate();
    },
    destroy() {
      destroyed = true;
      observer.disconnect();
      stopScroll?.();
      playing?.stop();
      progress.destroy();
      disposeResources(gl, { program, texture, geometry });
      stage.destroy();
    },
  };
}

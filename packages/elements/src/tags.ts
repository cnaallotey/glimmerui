import * as core from "@glimmerui/core";
import type { TagSpec } from "./element";
import type { Props } from "./props";

const background = (create: TagSpec["create"], props: Props, pointer: TagSpec["pointer"] = "hover"): TagSpec => ({
  create,
  props,
  pointer,
});
const image = (create: TagSpec["create"], props: Props, pointer: TagSpec["pointer"] = "tap"): TagSpec => ({
  create,
  props,
  pointer,
  image: true,
});

const n = "number";
const s = "string";
const b = "boolean";
const list = "list";

/** The images a transition moves through: the <img> and <video> tags inside it. */
function slides(element: HTMLElement) {
  const media = [...element.querySelectorAll<HTMLImageElement | HTMLVideoElement>(":scope > img, :scope > video")];
  return { images: media.map((m) => m.getAttribute("src") ?? "").filter(Boolean) };
}

/** Labels a transition with the descriptions of its images. */
function describeSlides(element: HTMLElement, options: any) {
  const images = [...element.querySelectorAll<HTMLImageElement>(":scope > img")].map((img) => ({
    src: img.src,
    alt: img.alt,
  }));
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", core.transitionLabel(images, options));
}

/** The words inside a text tag, or its text attribute. */
const words = (element: HTMLElement) => ({
  text: element.getAttribute("text") ?? (element.textContent ?? "").trim().replace(/[^\S\n]+/g, " "),
});

// The words are copied into the shadow root, where the effect can measure them
// without the line breaks and indentation of the page's HTML.
const TEXT_MARKUP = `<span id="stage" aria-hidden="true"></span><span id="text"></span>`;
const TEXT_CSS = `
:host { display: inline-block; overflow: visible; }
#text { position: relative; z-index: 1; color: transparent; white-space: pre; }
`;
function textTag(
  create: (host: HTMLElement, options: any, text: HTMLElement) => ReturnType<TagSpec["create"]>,
  props: Props,
  pointer: TagSpec["pointer"]
): TagSpec {
  return {
    props,
    pointer,
    css: TEXT_CSS,
    markup: TEXT_MARKUP,
    content: words,
    create(host, options, element) {
      const text = element.shadowRoot!.getElementById("text")!;
      text.textContent = options.text;
      const controller = create(host, options, text);
      return {
        ...controller,
        update(next: any) {
          text.textContent = next.text;
          controller.update(next);
        },
      };
    },
  };
}

export const tags: Record<string, TagSpec> = {
  "gl-shader-gradient": background(core.createShaderGradient, { colors: list, speed: n, intensity: n }, "center"),
  "gl-aurora": background(core.createAurora, { colors: list, background: s, speed: n, intensity: n }),
  "gl-dot-grid": background(core.createDotGrid, { color: s, accent: s, spacing: n, size: n, radius: n }),
  "gl-liquid-metal": background(core.createLiquidMetal, { count: n, tint: s, background: s, speed: n }),
  "gl-particles": background(core.createParticles, { count: n, color: s, accent: s, size: n, radius: n, speed: n }),
  "gl-mesh-gradient": background(core.createMeshGradient, { colors: list, grain: n, speed: n }),
  "gl-silk": background(core.createSilk, { color: s, sheen: s, folds: n, speed: n }),
  "gl-caustics": background(core.createCaustics, { deep: s, shallow: s, light: s, speed: n }),
  "gl-contour-lines": background(core.createContourLines, { color: s, accent: s, density: n, width: n, speed: n }),
  "gl-starfield": background(core.createStarfield, { color: s, background: s, density: n, speed: n }),
  "gl-voronoi": background(core.createVoronoi, { colors: list, line: s, scale: n, speed: n }),
  "gl-grid-floor": background(core.createGridFloor, { color: s, glow: s, background: s, speed: n }),
  "gl-ink-smoke": background(core.createInkSmoke, { color: s, background: s, speed: n }),
  "gl-light-rays": background(core.createLightRays, {
    color: s, background: s, origin: n, spread: n, intensity: n, speed: n,
  }),
  "gl-plasma": background(core.createPlasma, { colors: list, background: s, scale: n, intensity: n, speed: n }),
  "gl-clouds": background(core.createClouds, { sky: s, horizon: s, color: s, cover: n, speed: n }),
  "gl-waves": background(core.createWaves, { colors: list, background: s, height: n, swell: n, speed: n }),
  "gl-fireflies": background(core.createFireflies, { color: s, background: s, density: n, size: n, speed: n }),
  "gl-spotlight-card": background(core.createSpotlightCard, { color: s, background: s, radius: n, border: n }),
  "gl-border-beam": background(core.createBorderBeam, {
    color: s, tail: s, background: s, radius: n, border: n, length: n, beams: n, speed: n,
  }),

  "gl-image-distortion": image(core.createImageDistortion, { strength: n }, "hover"),
  "gl-lens-image": image(core.createLensImage, { zoom: n, size: n, fringe: n }, "hover"),
  "gl-image-reveal": image(core.createImageReveal, { revealSrc: s, scroll: b, progress: n }),
  "gl-halftone-image": image(core.createHalftoneImage, { cell: n, ink: s, paper: s, radius: n }),
  "gl-pixel-image": image(core.createPixelImage, { block: n, radius: n }),
  "gl-glitch-image": image(core.createGlitchImage, { strength: n }),
  "gl-dither-image": image(core.createDitherImage, { pixel: n, ink: s, paper: s, radius: n }),
  "gl-ascii-image": image(core.createAsciiImage, { cell: n, color: s, background: s, colored: b, radius: n }),
  "gl-duotone-image": image(core.createDuotoneImage, { dark: s, light: s }),
  "gl-fog-image": image(core.createFogImage, { frost: n, tint: s, radius: n }),
  "gl-kaleidoscope-image": image(core.createKaleidoscopeImage, { segments: n, speed: n }),
  "gl-rain-image": image(core.createRainImage, { amount: n, speed: n, fog: n, tint: s, radius: n }),
  "gl-ripple-image": image(core.createRippleImage, { strength: n, speed: n }, "drop"),
  "gl-scroll-image": image(core.createScrollImage, { strength: n, split: n }, "none"),
  "gl-page-curl": image(core.createPageCurl, { underSrc: s, paper: s, background: s, corner: n, curl: n }),
  // The card needs room to tilt.
  "gl-tilt-card": {
    ...image(core.createTiltCard, { maxTilt: n, radius: n, glare: n }, "center"),
    css: ":host { overflow: visible; }",
  },
  "gl-holo-card": {
    ...image(core.createHoloCard, { maxTilt: n, radius: n, glare: n, foil: n }, "center"),
    css: ":host { overflow: visible; }",
  },

  "gl-image-transition": {
    pointer: "none",
    props: { index: n, effect: s, duration: n, scroll: b, progress: n, video: b, paused: b },
    content: slides,
    // The images are there for the effect to read, and for browsers without it.
    css: "::slotted(img), ::slotted(video) { display: none !important; }",
    create(host, options, element) {
      describeSlides(element, options);
      const controller = core.createImageTransition(host, options);
      return {
        ...controller,
        update(next: any) {
          describeSlides(element, next);
          controller.update(next);
        },
      };
    },
  },

  // Goes around a real <button> or <a>, which keeps its own behavior.
  "gl-shader-button": {
    ...background(core.createShaderButton, { colors: list, speed: n }),
    focus: true,
    css: `
:host { display: inline-block; border-radius: 999px; isolation: isolate; }
::slotted(*) {
  display: inline-block; border: 0; border-radius: inherit; padding: 0.8rem 1.5rem;
  background: transparent; color: #fff; font: inherit; font-weight: 600;
  text-decoration: none; cursor: pointer;
}
`,
  },

  "gl-shader-text": textTag(core.createShaderText, { text: s, colors: list, speed: n }, "hover"),
  "gl-dissolve-text": textTag(
    core.createDissolveText as any,
    { text: s, color: s, glow: s, duration: n, scroll: b, progress: n },
    "none"
  ),

  "gl-cursor-trail": {
    pointer: "none",
    props: { color: s, tail: s, width: n, length: n },
    css: ":host { position: fixed; inset: 0; z-index: 9999; pointer-events: none; }",
    create: core.createCursorTrail,
  },
};

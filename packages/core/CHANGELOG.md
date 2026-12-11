# @glimmerui/core

## 0.3.0

### Minor Changes

- 939e318: - New package: `@glimmerui/elements`, with every effect as an HTML tag such as `<gl-aurora>`. It works on any site from one script tag.
  - Five new components: `Clouds`, `Waves`, `Fireflies`, `PageCurl` and `DissolveText`.
  - Colors: every color prop takes any CSS color, including variables such as `var(--brand)`, and follows theme changes.
  - Recovery: when the browser drops the page's WebGL context, effects keep their last frame and start again by themselves. They used to freeze until the page reloaded.
  - Core: `cssColor` gives your own effects colors that follow the theme, and `createImageEffect` specs can load a `second` image.

## 0.2.0

### Minor Changes

- bc2ffce: - New package: `@glimmerui/svelte`, with every component for Svelte 5 and SvelteKit.
  - Seven new components: `ImageTransition`, `ScrollImage`, `RippleImage`, `RainImage`, `LightRays`, `Plasma` and `BorderBeam`.
  - Video: every image component plays a video when `src` is one. `video` marks URLs without a video extension, and `paused` holds the current frame.
  - Scroll: `ImageReveal` takes `scroll` and `progress`. `useScrollProgress` (React, Vue and Nuxt), the `scrollProgress` action (Svelte) and `trackScroll` (core) measure progress for anything else.
  - Core: `createImageEffect` specs can take a `frame` hook that runs before every frame.

## 0.1.1

### Patch Changes

- 4c7e44b: Fix hard seams that could appear along the noise grid, most visibly as vertical edges in Aurora's curtains. Some GPU drivers computed a shared grid point differently from each neighbouring cell. ContourLines, Voronoi, Caustics and every other effect built on `noiseChunk` get the same fix. `noiseChunk` now also provides `gridPoint()`: wrap grid points in it before hashing them in your own shaders.

## 0.1.0

### Minor Changes

- d52e17f: First release of Glimmer UI: `ShaderGradient`, `ImageDistortion`, `TiltCard`, `ImageReveal`, `LensImage`, `Aurora`, `DotGrid`, `LiquidMetal`, `Particles`, `HalftoneImage`, `PixelImage`, `MeshGradient`, `Silk`, `Caustics`, `ContourLines`, `Starfield`, `Voronoi`, `GridFloor`, `InkSmoke`, `GlitchImage`, `DitherImage`, `AsciiImage`, `DuotoneImage`, `FogImage`, `KaleidoscopeImage`, `HoloCard`, `SpotlightCard`, `ShaderButton`, `ShaderText` and `CursorTrail` for React, Vue and Nuxt, sharing one WebGL context per page.

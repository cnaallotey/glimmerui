# Glimmer UI

Open source WebGL UI components for React, Vue, Nuxt, Svelte and plain HTML, animated with Motion.

## How it works

`@glimmerui/core` holds the WebGL effects (built on OGL) and is framework agnostic. Pointer and hover input is smoothed with Motion values and fed into shader uniforms. `@glimmerui/react`, `@glimmerui/vue`, `@glimmerui/svelte` and `@glimmerui/elements` are thin wrappers, so all of them get the same effects from one codebase.

## Components

| Component | What it does |
| --- | --- |
| `ShaderGradient` | Animated gradient background that bends around the pointer |
| `ImageDistortion` | Image with a pointer driven ripple and color split on hover |
| `TiltCard` | Image card that tilts in true perspective toward the pointer, with glare and rounded corners |
| `ImageReveal` | Two images; hovering dissolves from one to the other through an edge that spreads from the pointer |
| `LensImage` | Image with a round glass lens that follows the pointer and magnifies what's under it |
| `Aurora` | Night-sky background of flowing curtains of light that the pointer stirs |
| `DotGrid` | Background of dots that swell and part around the pointer |
| `LiquidMetal` | Background of chrome blobs that drift and merge, with one that follows the pointer |
| `Particles` | Background of drifting points that gather and swirl around the pointer |
| `HalftoneImage` | Image printed as a halftone of dots that opens into full color around the pointer |
| `PixelImage` | Image shown as a coarse mosaic that sharpens around the pointer |
| `MeshGradient` | Four colors blended across a softly warping surface, with film grain |
| `Silk` | Flowing folds of satin with a sheen along each crest |
| `Caustics` | The shifting web of light on the floor of a pool |
| `ContourLines` | A shifting topographic map whose lines ring around the pointer |
| `Starfield` | A flight through stars that streak past |
| `Voronoi` | Stained glass of drifting cells that light up near the pointer |
| `GridFloor` | A glowing perspective grid rolling toward you under a horizon glow |
| `InkSmoke` | A plume of smoke that rises from the pointer |
| `GlitchImage` | An image that breaks into a digital glitch on hover |
| `DitherImage` | An image in one-bit ordered dither with full color around the pointer |
| `AsciiImage` | An image drawn in text characters, with the real image around the pointer |
| `DuotoneImage` | A two-color print whose original colors spread from the pointer |
| `FogImage` | An image behind frosted glass that the pointer wipes clear |
| `KaleidoscopeImage` | An image folded into turning mirrored wedges |
| `HoloCard` | A tilt card with a holographic foil that shifts as it tilts |
| `SpotlightCard` | A card whose border lights up near the pointer |
| `ShaderButton` | A button with a live, flowing color fill |
| `ShaderText` | Text filled with flowing color that stays real, selectable text |
| `CursorTrail` | A glowing trail that follows the mouse across the page |
| `ImageTransition` | Shader transitions between images, by index or by scrolling |
| `ScrollImage` | An image that bends with the speed of the scroll |
| `RippleImage` | An image under water that ripples where the pointer moves or presses |
| `RainImage` | An image behind a rainy window that the pointer wipes dry |
| `LightRays` | Shafts of light that lean toward the pointer |
| `Plasma` | Glowing strands of energy that bend toward the pointer |
| `BorderBeam` | A card with a beam of light running around its border |
| `Clouds` | A sky of drifting clouds that part around the pointer |
| `Waves` | Layers of rolling waves that swell under the pointer |
| `Fireflies` | Points of light that wander, blink and gather around the pointer |
| `PageCurl` | An image on a page whose corner curls up after the pointer |
| `DissolveText` | Text that dissolves into view through a glowing edge |

## Packages

| Package | Purpose |
| --- | --- |
| `@glimmerui/core` | Shader effects and the Motion powered controllers |
| `@glimmerui/react` | React components |
| `@glimmerui/vue` | Vue components |
| `@glimmerui/nuxt` | Nuxt module that auto-imports the Vue components, client only |
| `@glimmerui/svelte` | Svelte 5 components |
| `@glimmerui/elements` | HTML tags such as `<gl-aurora>`, for any site |

## Install

```bash
npm install @glimmerui/react   # React
npm install @glimmerui/vue     # Vue
npm install @glimmerui/nuxt    # Nuxt
npm install @glimmerui/svelte  # Svelte and SvelteKit
npm install @glimmerui/elements # HTML tags
```

## Usage

React (the bundle is marked `"use client"`, so it works in the Next.js App Router):

```tsx
import { ShaderGradient, ImageDistortion } from "@glimmerui/react";

<ShaderGradient colors={["#3b1d8f", "#e0457b", "#f9b44c"]} className="h-64">
  <h1>Hello</h1>
</ShaderGradient>

<ImageDistortion src="/photo.jpg" alt="Team photo" className="h-80" />
```

Vue:

```vue
<script setup>
import { ShaderGradient, ImageDistortion } from "@glimmerui/vue";
</script>

<template>
  <ShaderGradient :colors="['#3b1d8f', '#e0457b', '#f9b44c']" class="h-64">
    <h1>Hello</h1>
  </ShaderGradient>

  <ImageDistortion src="/photo.jpg" alt="Team photo" class="h-80" />
</template>
```

Nuxt: add the module and use the components anywhere, without imports. They render on the client only, because WebGL only exists in the browser.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ["@glimmerui/nuxt"],
  // Optional: glimmerui: { prefix: "Gl" } gives <GlTiltCard>.
});
```

Svelte 5:

```svelte
<script>
  import { ShaderGradient, ImageDistortion } from "@glimmerui/svelte";
</script>

<ShaderGradient colors={["#3b1d8f", "#e0457b", "#f9b44c"]} class="h-64">
  <h1>Hello</h1>
</ShaderGradient>

<ImageDistortion src="/photo.jpg" alt="Team photo" class="h-80" />
```

Plain HTML, with no build step:

```html
<script src="https://cdn.jsdelivr.net/npm/@glimmerui/elements@0.3"></script>

<gl-shader-gradient colors="#3b1d8f, #e0457b, #f9b44c" style="height: 16rem">
  <h1>Hello</h1>
</gl-shader-gradient>
```

Colors can be any CSS color, including a variable such as `var(--brand)`. Effects follow it when the theme changes.

Every component passes other attributes (`id`, `style`, `data-*`, `aria-*`, event handlers) to its root element, and the React components forward `ref` to it (`bind:ref` in Svelte). Hover effects respond to mouse and pen, not touch.

Every image component also plays a video: pass its URL as `src`. `ImageReveal` and `ImageTransition` can follow the scroll, and `useScrollProgress` (React, Vue, Nuxt) or the `scrollProgress` action (Svelte) drives any other prop.

Image and video sources must be same origin or served with CORS headers, because WebGL cannot read cross origin pixels otherwise.

## Principles

1. Every component falls back to plain CSS when WebGL is unavailable, and starts again by itself if the browser drops it.
2. Animation pauses offscreen and respects `prefers-reduced-motion`. With reduced motion you get a still frame that updates only on input.
3. The canvas lives in its own host element, so no framework reconciles it.
4. Shared plumbing (context, resize, visibility, cleanup) lives in one `createStage` helper, so a new effect only describes its scene.

## Development

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test        # in Chrome, after pnpm build

# Each dev script builds the packages it uses first.

pnpm --filter react-playground dev
pnpm --filter vue-playground dev
pnpm --filter nuxt-playground dev
pnpm --filter svelte-playground dev

# Marketing site and docs (Astro + Starlight), at http://localhost:4321/glimmerui/
pnpm --filter site dev
```

The site is live at https://cnaallotey.github.io/glimmerui/ and redeploys on every push to `main` that touches it (`.github/workflows/pages.yml`). It lives in `apps/site`, served under the `/glimmerui` base path: write internal links as `/docs/...` in Markdown, and wrap them with `withBase()` from `src/lib/url.ts` in `.astro` and `.tsx` files. The landing page is `src/pages/index.astro`, and the docs are MDX files in `src/content/docs/docs/`. Live demos in the docs are React islands in `src/components/demos/`: each lists its controls and presets, and `Demo.tsx` does the rest. After adding or renaming a page, run `pnpm --filter site og` to render its social card.

## Adding an effect

1. Add a `create...` function in `packages/core/src` and export it from `index.ts`. Backgrounds build on `createBackground`, image effects on `createImageEffect` and cards on `createTiltEffect`, which handle resizing, the pointer, reduced motion, fallbacks and recovery. Wrap color options in `cssColor()` so they follow the theme.
2. If it needs a program of its own, use `createStage` inside `recoverable`, drive inputs with `animateTo` and `bindValue`, and call `stage.watchColors` once the program exists. Give the controller an `update(options)` that changes uniforms in place.
3. Add a thin wrapper in `packages/react`, `packages/vue` and `packages/svelte`, its name in `packages/nuxt/src/module.ts`, and a tag in `packages/elements/src/tags.ts`. Put it in each playground.
4. Add its options to `apps/e2e/tests/effects.ts`. The tests then check that it draws, updates, cleans up, falls back and exists in every package.
5. Add a docs page and a demo, and run `pnpm --filter site og` for its social card.

## Shared context

Browsers allow roughly 16 WebGL contexts per page. Glimmer uses one offscreen context for every effect and copies each result into a plain 2D canvas inside its component, so a page can hold any number of effects. This keeps normal DOM stacking, so text and children sit above the effect. Try `apps/react-playground` with `?stress=24`.

## Releasing

Versions and changelogs are managed with [Changesets](https://changesets.dev). The six `@glimmerui/*` packages always share one version.

1. In a pull request that changes a package, run `pnpm changeset` and describe the change.
2. When it merges, the Release workflow opens or updates a "Version packages" pull request that bumps versions and writes the changelogs.
3. Merging that pull request publishes to npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored in GitHub, and creates git tags and GitHub releases.

### One-time setup

npm only lets you add a trusted publisher to a package that already exists, so the first release is published by hand.

1. Create the `glimmerui` organization on npmjs.com.
2. In the GitHub repository, under Settings, Actions, General, enable "Allow GitHub Actions to create and approve pull requests".
3. Publish the first version from your machine:

   ```bash
   npm login
   pnpm version-packages   # applies .changeset/initial-release.md: 0.0.0 to 0.1.0
   git commit -am "Release 0.1.0"
   pnpm release            # builds and publishes the four packages
   git push --follow-tags
   ```

4. On npmjs.com, open each package's settings and add a GitHub Actions trusted publisher with the repository `cnaallotey/glimmerui` and the workflow file `release.yml`. Then, under "Publishing access", disallow tokens.

From then on, releases go out through the workflow.

## License

MIT

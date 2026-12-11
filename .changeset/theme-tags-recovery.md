---
"@glimmerui/core": minor
"@glimmerui/react": minor
"@glimmerui/vue": minor
"@glimmerui/nuxt": minor
"@glimmerui/svelte": minor
"@glimmerui/elements": minor
---

- New package: `@glimmerui/elements`, with every effect as an HTML tag such as `<gl-aurora>`. It works on any site from one script tag.
- Five new components: `Clouds`, `Waves`, `Fireflies`, `PageCurl` and `DissolveText`.
- Colors: every color prop takes any CSS color, including variables such as `var(--brand)`, and follows theme changes.
- Recovery: when the browser drops the page's WebGL context, effects keep their last frame and start again by themselves. They used to freeze until the page reloaded.
- Core: `cssColor` gives your own effects colors that follow the theme, and `createImageEffect` specs can load a `second` image.

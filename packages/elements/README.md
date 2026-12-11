# @glimmerui/elements

Every Glimmer UI effect as an HTML tag, for any site, with no framework and no build step.

```html
<script src="https://cdn.jsdelivr.net/npm/@glimmerui/elements@0.3"></script>

<gl-aurora style="height: 24rem">
  <h1>Night shift</h1>
</gl-aurora>

<gl-tilt-card src="/photo.jpg" alt="Team photo" max-tilt="0.3" style="height: 20rem"></gl-tilt-card>
```

Or with a bundler:

```bash
npm install @glimmerui/elements
```

```js
import "@glimmerui/elements";
```

A tag is its component's name in lower case, with `gl-` in front. Attributes are the component's props, with dashes: `maxTilt` is `max-tilt`. Lists are separated by commas, and options are properties too: `element.speed = 2`.

Give each tag a height. Images and videos must be same origin or served with CORS headers.

// The tests drive the core from the page: window.G is @glimmerui/core.
import * as core from "@glimmerui/core";

window.G = core;

/** Adds an empty box for an effect to draw in. */
window.box = (style = "") => {
  const el = document.createElement("div");
  el.className = "box";
  el.style.cssText = style;
  document.body.append(el);
  return el;
};

/** One pixel of an effect as [r, g, b, a]. x and y run from 0 to 1, from the top left. */
window.pixel = (el, x = 0.5, y = 0.5) => {
  const canvas = el.querySelector("canvas");
  const at = (n, size) => Math.min(size - 1, Math.floor(n * size));
  return [...canvas.getContext("2d").getImageData(at(x, canvas.width), at(y, canvas.height), 1, 1).data];
};

/** A number that changes when any of the effect's pixels do, give or take. */
window.print = (el) => {
  const canvas = el.querySelector("canvas");
  const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
  let hash = 0;
  for (let i = 0; i < data.length; i += 101) hash = (hash * 31 + data[i]) | 0;
  return hash;
};

/** The difference between the effect's lightest and darkest pixels, 0 when it's blank. */
window.contrast = (el) => {
  const canvas = el.querySelector("canvas");
  if (!canvas?.width) return 0;
  const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < data.length; i += 4 * 7) {
    const v = ((data[i] + data[i + 1] + data[i + 2]) * data[i + 3]) / 255;
    min = Math.min(min, v);
    max = Math.max(max, v);
  }
  return max - min;
};

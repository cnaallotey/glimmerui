import { Color } from "ogl";

/**
 * Marks a uniform's value as a CSS color: a hex value, a name, rgb(), oklch(),
 * light-dark(), currentColor or a var(). Return it from a spec's uniforms, and
 * the shader gets a vec3 that follows theme changes.
 */
export class CssColor {
  constructor(readonly css: string) {}
}

export const cssColor = (css: string) => new CssColor(css);

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/;

let pixel: CanvasRenderingContext2D | null | undefined;

/** Turns a computed color into 0 to 1 channels. Alpha is dropped. */
function toRgb(computed: string): [number, number, number] {
  const m = RGB.exec(computed);
  if (m) return [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255];
  // Other color spaces, such as oklch, keep their own notation. Painting one
  // pixel converts any of them.
  if (pixel === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    pixel = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!pixel) return [0, 0, 0];
  pixel.clearRect(0, 0, 1, 1);
  pixel.fillStyle = "#000";
  pixel.fillStyle = computed;
  pixel.fillRect(0, 0, 1, 1);
  const [r, g, b] = pixel.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

const TRANSITION_EVENTS = ["transitionrun", "transitionstart", "transitionend", "transitioncancel"];

/**
 * An invisible element that has a color, to learn what it computes to inside
 * the container and hear when that changes. A tiny transition on it ends
 * whenever its computed color changes, whatever the cause: a class on an
 * ancestor, the system theme or a new stylesheet.
 */
function createProbe(container: HTMLElement, onChange: () => void) {
  const el = document.createElement("span");
  el.style.cssText =
    "position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none";
  const handle = (e: Event) => {
    // The container's own ancestors shouldn't hear about this.
    e.stopPropagation();
    if (e.type === "transitionend") onChange();
  };
  for (const type of TRANSITION_EVENTS) el.addEventListener(type, handle);
  container.appendChild(el);
  return {
    set(css: string) {
      // No transition while the color is set, so it reads back at once.
      el.style.setProperty("transition", "none", "important");
      el.style.color = "";
      el.style.color = css;
      const valid = el.style.color !== "";
      void getComputedStyle(el).color;
      // Important, since reduced-motion resets often turn transitions off.
      el.style.setProperty("transition", "color 1ms", "important");
      return valid;
    },
    read: () => toRgb(getComputedStyle(el).color),
    remove() {
      for (const type of TRANSITION_EVENTS) el.removeEventListener(type, handle);
      el.remove();
    },
  };
}

type Uniforms = Record<string, { value: any }>;

/**
 * Lets uniforms hold CSS colors: each one that has a CssColor becomes a vec3,
 * now and whenever a CssColor is assigned to it. Call refresh when the container
 * becomes visible again, since nothing is heard while it's display: none.
 */
export function watchColors(
  container: HTMLElement,
  uniforms: Uniforms,
  onChange: () => void
): { refresh(): void; destroy(): void } {
  const refreshes: (() => void)[] = [];
  const cleanups: (() => void)[] = [];

  for (const [name, uniform] of Object.entries(uniforms)) {
    if (!(uniform.value instanceof CssColor)) continue;
    let css: string | undefined;
    let color: unknown;
    let probe: ReturnType<typeof createProbe> | null = null;

    const refresh = () => {
      if (!probe) return;
      color = new Color(...probe.read());
      onChange();
    };
    const dropProbe = () => {
      probe?.remove();
      probe = null;
    };
    const assign = (value: unknown) => {
      if (!(value instanceof CssColor)) {
        css = undefined;
        dropProbe();
        color = value;
        return;
      }
      if (value.css === css) return;
      css = value.css;
      // Most colors are plain hex, which never changes and needs no element.
      if (HEX.test(css)) {
        dropProbe();
        color = new Color(css);
        return;
      }
      probe ??= createProbe(container, refresh);
      if (!probe.set(css)) {
        console.warn(`Glimmer UI: "${css}" isn't a CSS color.`);
        probe.set("#000");
      }
      color = new Color(...probe.read());
    };

    assign(uniform.value);
    uniforms[name] = {
      get value() {
        return color;
      },
      set value(next) {
        assign(next);
      },
    };
    refreshes.push(refresh);
    cleanups.push(dropProbe);
  }

  return {
    refresh: () => refreshes.forEach((refresh) => refresh()),
    destroy: () => cleanups.forEach((cleanup) => cleanup()),
  };
}

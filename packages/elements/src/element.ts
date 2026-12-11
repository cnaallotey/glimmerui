import { parseAttribute, toAttribute, type Props } from "./props";

/** Anything a create function returns. */
interface Controller {
  update(options: any): void;
  destroy(): void;
  setPointer?(x: number, y: number): void;
  setHover?(value: number): void;
  setIntensity?(value: number): void;
  drop?(x: number, y: number): void;
}

export interface TagSpec {
  create(host: HTMLElement, options: any, element: HTMLElement): Controller;
  props: Props;
  /**
   * How the pointer plays a part.
   * - hover: follows the mouse while it's over the element
   * - tap: the same, and on touch screens a tap switches it on and off
   * - drop: the same as hover, and a press drops a ripple
   * - center: the same as hover, and leaving moves it back to the middle
   * - none: it doesn't
   */
  pointer: "hover" | "tap" | "drop" | "center" | "none";
  /** An image to screen readers, described by alt. */
  image?: boolean;
  /** The element's own CSS, after the base below. */
  css?: string;
  /** Extra options from the element, such as its text or the images inside it. */
  content?(element: HTMLElement): Record<string, unknown>;
  /** Markup for the shadow root. Must hold a #stage. */
  markup?: string;
  /** Focus inside the element counts as hovering. */
  focus?: boolean;
}

const BASE_CSS = `
:host { display: block; position: relative; overflow: hidden; }
:host([hidden]) { display: none; }
#stage { position: absolute; inset: 0; pointer-events: none; }
#content { position: relative; z-index: 1; display: block; }
`;
const MARKUP = `<div id="stage" aria-hidden="true"></div><slot id="content"></slot>`;

// Importing this on a server defines nothing, rather than failing.
const Base = (typeof HTMLElement === "undefined" ? class {} : HTMLElement) as typeof HTMLElement;

/** Hover effects follow mouse and pen. Touch has no hover, matching CSS :hover. */
const hovers = (e: PointerEvent) => e.pointerType !== "touch";

export function defineTag(name: string, spec: TagSpec) {
  if (typeof customElements === "undefined" || customElements.get(name)) return;

  const props: Props = { ...spec.props, ...(spec.image && { src: "string", video: "boolean", paused: "boolean" }) };
  const byAttribute = new Map(Object.keys(props).map((prop) => [toAttribute(prop), prop]));

  // Every option is a property too, as in element.speed = 2, unless the name
  // already means something on every element, such as scroll.
  const properties = Object.keys(props).filter((prop) => !(prop in Base.prototype));

  class GlimmerElement extends Base {
    static observedAttributes = [...byAttribute.keys(), ...(spec.image ? ["alt"] : [])];

    #controller: Controller | undefined;
    #set: Record<string, unknown> = {};
    #queued = false;
    #tapped = false;
    #observer: MutationObserver | undefined;

    constructor() {
      super();
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${BASE_CSS}${spec.css ?? ""}</style>${spec.markup ?? MARKUP}`;
      this.#listen();
    }

    connectedCallback() {
      // Properties set before the tag was defined sit on the instance and would
      // hide the accessors below.
      for (const prop of properties) {
        if (!Object.prototype.hasOwnProperty.call(this, prop)) continue;
        const value = (this as any)[prop];
        delete (this as any)[prop];
        (this as any)[prop] = value;
      }
      this.#describe();
      // Children may not have been parsed yet, and a moved element shouldn't rebuild.
      this.#queue();
      if (spec.content) {
        this.#observer = new MutationObserver(() => this.#queue());
        this.#observer.observe(this, {
          childList: true,
          subtree: true,
          characterData: true,
          attributeFilter: ["src", "alt"],
        });
      }
    }

    disconnectedCallback() {
      this.#observer?.disconnect();
      queueMicrotask(() => {
        if (this.isConnected) return;
        this.#controller?.destroy();
        this.#controller = undefined;
      });
    }

    attributeChangedCallback() {
      this.#describe();
      this.#queue();
    }

    /** The options as they stand: properties set from script win over attributes. */
    get options(): Record<string, unknown> {
      const options: Record<string, unknown> = { ...spec.content?.(this) };
      for (const [attribute, prop] of byAttribute) {
        const value = this.#set[prop] ?? parseAttribute(props[prop], this.getAttribute(attribute));
        if (value !== undefined) options[prop] = value;
      }
      return options;
    }

    /** The running effect, for setPointer and the like. Undefined until it starts. */
    get controller(): Controller | undefined {
      return this.#controller;
    }

    read(prop: string): unknown {
      return this.#set[prop] ?? parseAttribute(props[prop], this.getAttribute(toAttribute(prop)));
    }

    write(prop: string, value: unknown) {
      if (value === undefined || value === null) delete this.#set[prop];
      else this.#set[prop] = value;
      this.#queue();
    }

    /** Creates or updates the effect once, after everything that changes now. */
    #queue() {
      if (this.#queued) return;
      this.#queued = true;
      queueMicrotask(() => {
        this.#queued = false;
        if (!this.isConnected) return;
        const options = this.options;
        // Image effects have nothing to show without an image.
        if (spec.image && !options.src) return;
        if (this.#controller) this.#controller.update(options);
        else this.#controller = spec.create(this.shadowRoot!.getElementById("stage")!, options, this);
      });
    }

    #describe() {
      if (!spec.image) return;
      const alt = this.getAttribute("alt");
      // With no alt, leave it to whatever role or label the page sets.
      if (alt === null) return;
      this.setAttribute("role", alt ? "img" : "presentation");
      if (alt) this.setAttribute("aria-label", alt);
      else this.removeAttribute("aria-label");
    }

    #hover(value: number) {
      const c = this.#controller;
      if (c?.setIntensity) c.setIntensity(value);
      else c?.setHover?.(value);
    }

    #point(e: PointerEvent) {
      const r = this.getBoundingClientRect();
      const at: [number, number] = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      this.#controller?.setPointer?.(...at);
      return at;
    }

    #listen() {
      if (spec.pointer === "none") return;
      this.addEventListener("pointerenter", (e) => {
        if (!hovers(e)) return;
        this.#point(e);
        this.#hover(1);
      });
      this.addEventListener("pointermove", (e) => this.#point(e));
      this.addEventListener("pointerleave", (e) => {
        if (!hovers(e) && spec.pointer === "tap") return;
        this.#hover(0);
        if (spec.pointer === "center") this.#controller?.setPointer?.(0.5, 0.5);
      });
      this.addEventListener("pointerdown", (e) => {
        if (spec.pointer === "drop") this.#controller?.drop?.(...this.#point(e));
        else if (spec.pointer === "tap" && !hovers(e)) {
          this.#tapped = !this.#tapped;
          this.#point(e);
          this.#hover(this.#tapped ? 1 : 0);
        }
      });
      if (!spec.focus) return;
      this.addEventListener("focusin", (e) => {
        if (!(e.target as Element).matches(":focus-visible")) return;
        this.#controller?.setPointer?.(0.5, 0.5);
        this.#hover(1);
      });
      this.addEventListener("focusout", () => this.#hover(0));
    }
  }

  for (const prop of properties) {
    Object.defineProperty(GlimmerElement.prototype, prop, {
      configurable: true,
      enumerable: true,
      get(this: GlimmerElement) {
        return this.read(prop);
      },
      set(this: GlimmerElement, value: unknown) {
        this.write(prop, value);
      },
    });
  }

  customElements.define(name, GlimmerElement);
}

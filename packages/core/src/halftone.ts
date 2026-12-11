import { cssColor } from "./color";
import { createImageEffect, type ImageEffectBaseOptions, type ImageEffectController } from "./imageEffect";
import { halftoneFragment } from "./shaders";

export interface HalftoneImageOptions extends ImageEffectBaseOptions {
  /** Distance between dot centers, in CSS pixels. Defaults to 8. */
  cell?: number;
  /** Dot color, as any CSS color. Defaults to near-black. */
  ink?: string;
  /** Paper color behind the dots, as any CSS color. Defaults to off-white. */
  paper?: string;
  /** Radius of the full-color area around the pointer, in CSS pixels. Defaults to 140. */
  radius?: number;
}

export type HalftoneImageController = ImageEffectController<HalftoneImageOptions>;

export function createHalftoneImage(
  container: HTMLElement,
  options: HalftoneImageOptions
): HalftoneImageController {
  return createImageEffect(container, options, {
    fragment: halftoneFragment,
    resolve: (o) => ({
      cell: Math.max(2, o.cell ?? 8),
      ink: o.ink ?? "#0e0d12",
      paper: o.paper ?? "#fafafa",
      radius: o.radius ?? 140,
    }),
    uniforms: (r) => ({
      uCell: r.cell,
      uInk: cssColor(r.ink),
      uPaper: cssColor(r.paper),
      uRadius: r.radius,
    }),
  });
}

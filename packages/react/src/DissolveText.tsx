import { forwardRef, useRef, type HTMLAttributes } from "react";
import { createDissolveText, type DissolveTextOptions } from "@glimmerui/core";
import { hostStyle, useController } from "./shared";

export interface DissolveTextProps
  extends DissolveTextOptions,
    Omit<HTMLAttributes<HTMLSpanElement>, "children" | "color"> {}

/**
 * Text that dissolves into view. The real text stays in the page, transparent
 * but selectable and read by screen readers; the effect draws behind it.
 */
export const DissolveText = forwardRef<HTMLSpanElement, DissolveTextProps>(function DissolveText(
  { text, color, glow, duration, scroll, progress, style, ...rest },
  ref
) {
  const textRef = useRef<HTMLSpanElement>(null);
  const { host } = useController(
    (el, options) => createDissolveText(el, options, textRef.current ?? undefined),
    { text, color, glow, duration, scroll, progress },
    [text, color, glow, duration, scroll, progress]
  );

  return (
    <span ref={ref} {...rest} style={{ position: "relative", display: "inline-block", ...style }}>
      <span ref={host} aria-hidden style={hostStyle} />
      <span ref={textRef} style={{ position: "relative", zIndex: 1, color: "transparent", whiteSpace: "pre" }}>
        {text}
      </span>
    </span>
  );
});

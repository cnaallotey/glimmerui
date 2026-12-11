<script lang="ts">
  import { createDissolveText, type DissolveTextOptions } from "@glimmerui/core";
  import type { HTMLAttributes } from "svelte/elements";
  import { useController } from "./controller.svelte.js";
  import type { EffectProps } from "./types.js";

  let {
    text,
    color,
    glow,
    duration,
    scroll,
    progress,
    style = "",
    ref = $bindable(),
    ...rest
  }: EffectProps<DissolveTextOptions, Omit<HTMLAttributes<HTMLSpanElement>, "children">> = $props();

  // The real text stays in the page, transparent but selectable and read by
  // screen readers; the effect draws behind it.
  let textElement = $state<HTMLElement>();
  const effect = useController(
    (host, options: DissolveTextOptions) => createDissolveText(host, options, textElement),
    () => ({ text, color, glow, duration, scroll, progress })
  );
</script>

<span bind:this={ref} {...rest} style="position: relative; display: inline-block; {style}">
  <span bind:this={effect.host} aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none"></span><span
    bind:this={textElement}
    style="position: relative; z-index: 1; color: transparent; white-space: pre">{text}</span
  >
</span>

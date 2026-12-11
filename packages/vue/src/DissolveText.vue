<script setup lang="ts">
import { ref } from "vue";
import { createDissolveText, type DissolveTextOptions } from "@glimmerui/core";
import { useController } from "./useController";

const props = defineProps<DissolveTextOptions>();
const textEl = ref<HTMLSpanElement | null>(null);

// The real text stays in the page, transparent but selectable and read by
// screen readers; the effect draws behind it.
const { host } = useController(
  (el, options) => createDissolveText(el, options, textEl.value ?? undefined),
  () => ({
    text: props.text,
    color: props.color,
    glow: props.glow,
    duration: props.duration,
    scroll: props.scroll,
    progress: props.progress,
  })
);
</script>

<template>
  <span style="position: relative; display: inline-block">
    <span ref="host" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none" />
    <span ref="textEl" style="position: relative; z-index: 1; color: transparent; white-space: pre">{{ text }}</span>
  </span>
</template>

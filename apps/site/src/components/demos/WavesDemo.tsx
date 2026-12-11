import { Waves } from "@glimmerui/react";
import { color, colors, range } from "./controls";
import { Demo } from "./Demo";

const controls = [
  colors("colors", ["#8fd3e8", "#2f7fb5", "#0b2a4a"]),
  color("background", "#f3ead8"),
  range("height", 0.62, 0.1, 1, 0.02),
  range("swell", 1, 0, 3, 0.1),
  range("speed", 1, 0, 3, 0.1),
];
const presets = {
  Sea: {},
  Dunes: { colors: ["#f7b267", "#f25f5c", "#70163c"], background: "#fff4e0", swell: 1.8, speed: 0.5 },
  Hills: { colors: ["#a8d5a2", "#4f9d69", "#16423c"], background: "#dff3f7", swell: 2.4, speed: 0.3 },
};

export function WavesDemo() {
  return (
    <Demo
      name="Waves"
      controls={controls}
      presets={presets}
      render={(p) => <Waves className="demo-stage" {...p} />}
    />
  );
}

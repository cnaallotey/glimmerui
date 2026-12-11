import { Clouds } from "@glimmerui/react";
import { color, range } from "./controls";
import { Demo } from "./Demo";

const controls = [
  color("sky", "#3f8fd6"),
  color("horizon", "#cfe6f5"),
  color("color", "#ffffff"),
  range("cover", 0.5, 0, 1, 0.05),
  range("speed", 1, 0, 3, 0.1),
];
const presets = {
  Noon: {},
  Sunset: { sky: "#33406b", horizon: "#f0a27a", color: "#ffe3cf" },
  Storm: { sky: "#2b3440", horizon: "#6d7886", color: "#b9c2cc", cover: 0.9, speed: 2 },
};

export function CloudsDemo() {
  return (
    <Demo
      name="Clouds"
      controls={controls}
      presets={presets}
      render={(p) => <Clouds className="demo-stage" {...p} />}
    />
  );
}

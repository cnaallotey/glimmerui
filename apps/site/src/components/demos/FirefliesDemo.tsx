import { Fireflies } from "@glimmerui/react";
import { color, range } from "./controls";
import { Demo } from "./Demo";

const controls = [
  color("color", "#e8f27a"),
  color("background", "#0a1410"),
  range("density", 1, 0.2, 4, 0.1),
  range("size", 2.5, 1, 6, 0.25),
  range("speed", 1, 0, 3, 0.1),
];
const presets = {
  Meadow: {},
  Embers: { color: "#ff8a3d", background: "#150806", speed: 1.8 },
  Plankton: { color: "#63e6ff", background: "#03111f", density: 2.4, size: 1.75, speed: 0.6 },
};

export function FirefliesDemo() {
  return (
    <Demo
      name="Fireflies"
      controls={controls}
      presets={presets}
      render={(p) => <Fireflies className="demo-stage" {...p} />}
    />
  );
}

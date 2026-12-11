import { PageCurl } from "@glimmerui/react";
import { withBase } from "@/lib/url";
import { color, range } from "./controls";
import { Demo } from "./Demo";

const controls = [
  range("corner", 56, 0, 160, 4),
  range("curl", 34, 6, 80, 2),
  color("paper", "#f4f1ea"),
];
const presets = {
  Standard: {},
  Flat: { corner: 0 },
  "Rolled up": { corner: 120, curl: 60, paper: "#ffd9a0" },
};

export function PageCurlDemo() {
  return (
    <Demo
      name="PageCurl"
      controls={controls}
      presets={presets}
      image={{ src: "/demo-spheres.png", alt: "Four glossy spheres on a page, with a warm dotted pattern underneath" }}
      fixed={{ underSrc: "/under.jpg" }}
      render={(p) => <PageCurl className="demo-stage" underSrc={withBase("/demo-alt.png")} {...p} />}
    />
  );
}

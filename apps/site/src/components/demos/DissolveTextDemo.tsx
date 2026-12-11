import { useState } from "react";
import { DissolveText } from "@glimmerui/react";
import { color, range, text } from "./controls";
import { Demo } from "./Demo";

const controls = [
  text("text", "Out of thin air"),
  color("color", "#f4f4f6", "currentColor"),
  color("glow", "#f9b44c"),
  range("duration", 1.4, 0.3, 5, 0.1),
];
const presets = {
  Ember: {},
  Frost: { color: "#e6fbff", glow: "#38bdf8", duration: 2 },
  Ink: { color: "#e0457b", glow: "#3b1d8f", duration: 3 },
};

export function DissolveTextDemo() {
  const [plays, setPlays] = useState(0);
  return (
    <Demo
      name="DissolveText"
      controls={controls}
      presets={presets}
      sized={false}
      render={(p) => (
        <div className="demo-stage demo-stage--card" style={{ background: "#0e0d12", alignContent: "center", gap: "1.5rem" }}>
          <DissolveText
            key={`${plays} ${p.color} ${p.glow} ${p.duration}`}
            {...p}
            style={{ fontSize: "clamp(2rem, 6vw, 4rem)", fontWeight: 600, letterSpacing: "-0.03em", lineHeight: 1.15 }}
          />
          <button type="button" className="demo-toggle" onClick={() => setPlays(plays + 1)}>
            Play again
          </button>
        </div>
      )}
    />
  );
}

import { expect, test } from "@playwright/test";
import { codeFor } from "../../site/src/components/demos/code";
import { changedProps, color, colors, range, readLink, select, text, toggle, writeLink } from "../../site/src/components/demos/controls";

const controls = [
  range("speed", 1, 0, 3, 0.1),
  color("tint", "#112233"),
  colors("colors", ["#000000", "#ffffff"]),
  toggle("colored", true),
  select("effect", "wipe", ["wipe", "zoom"]),
  text("text", "Hi"),
];
const start = Object.fromEntries(controls.map((c) => [c.name, c.value]));

test.describe("shared links", () => {
  test("bring back what they were made from", () => {
    const values = { ...start, speed: 2.5, tint: "#abcdef", colors: ["#010203", "#040506"], colored: false, effect: "zoom" };
    const link = writeLink(controls, values);
    expect(link).toBe("?speed=2.5&tint=abcdef&colors=010203-040506&colored=0&effect=zoom");
    expect({ ...start, ...readLink(controls, link) }).toEqual(values);
    expect(writeLink(controls, start)).toBe("");
  });

  test("ignore anything that isn't valid", () => {
    expect(readLink(controls, "?speed=&tint=red&colors=000000&colored=yes&effect=explode&other=1")).toEqual({});
    expect(readLink(controls, "?speed=99")).toEqual({ speed: 3 });
    expect(readLink(controls, "?speed=-5")).toEqual({ speed: 0 });
    expect(readLink(controls, "?tint=%22%3E%3Cscript%3E")).toEqual({});
  });

  test("never carry text, which ends up in copied code", () => {
    expect(writeLink(controls, { ...start, text: "changed" })).toBe("");
    expect(readLink(controls, "?text=evil")).toEqual({});
  });
});

test.describe("code", () => {
  const props = changedProps(controls, { ...start, speed: 2, colors: ["#111111", "#222222"] });

  test("has only what changed", () => {
    expect(props).toEqual({ speed: 2, colors: ["#111111", "#222222"], colored: true, text: "Hi" });
  });

  test("is right for each framework", () => {
    const snippet = { name: "Thing", props: { speed: 2, colors: ["#111111", "#222222"], colored: true } };
    expect(codeFor("React", snippet)).toContain('colors={["#111111", "#222222"]}');
    expect(codeFor("React", snippet)).toContain("speed={2}");
    expect(codeFor("Vue", snippet)).toContain(`:colors="['#111111', '#222222']"`);
    expect(codeFor("Svelte", snippet)).toContain('from "@glimmerui/svelte"');
    expect(codeFor("JavaScript", snippet)).toContain("createThing(element, {");
    expect(codeFor("HTML", snippet)).toContain('<gl-thing\n  speed="2"\n  colors="#111111, #222222"\n  colored\n');
    expect(codeFor("HTML", { name: "ShaderText", props: { text: "a <b>" }, sized: false })).toContain(
      "<gl-shader-text>a &lt;b></gl-shader-text>"
    );
  });

  test("keeps quotes in text from breaking out", () => {
    const snippet = { name: "Thing", props: { text: `a "b" <c> {d}` } };
    expect(codeFor("React", snippet)).toContain('text={"a \\"b\\" <c> {d}"}');
    expect(codeFor("Vue", snippet)).toContain('text="a &quot;b&quot; <c> {d}"');
    expect(codeFor("HTML", snippet)).toContain('text="a &quot;b&quot; <c> {d}"');
  });
});

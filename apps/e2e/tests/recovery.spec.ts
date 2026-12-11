import { expect, loseContext, restoreContext as restore, test } from "./page";

// Fills the element with its color; hovering turns the red up.
const flat = `
  precision highp float;
  uniform vec3 uColor;
  uniform float uHover;
  void main() { gl_FragColor = vec4(uColor + vec3(uHover, 0.0, 0.0), 1.0); }
`;

async function addFlat(lab: any, color: string) {
  await lab.evaluate(
    ([fragment, color]: string[]) => {
      window.el = window.box();
      window.fx = window.G.createBackground(
        window.el,
        { color },
        {
          fragment,
          resolve: (o: any) => o,
          uniforms: (o: any) => ({ uColor: window.G.cssColor(o.color) }),
          fallback: () => "none",
        }
      );
    },
    [flat, color]
  );
}
const middle = (lab: any) => lab.evaluate(() => window.pixel(window.el));

test("an effect comes back with its options and hover", async ({ lab }) => {
  await addFlat(lab, "#00ff00");
  await lab.evaluate(() => {
    window.fx.update({ color: "#0000ff" });
    window.fx.setHover(1);
  });
  await expect.poll(() => middle(lab)).toEqual([255, 0, 255, 255]);
  const canvas = await lab.evaluateHandle(() => window.el.querySelector("canvas"));

  expect(await loseContext(lab)).toBe(1);
  await lab.waitForTimeout(300);
  expect(await middle(lab), "the last frame stays up meanwhile").toEqual([255, 0, 255, 255]);

  // Changes made meanwhile aren't lost.
  await lab.evaluate(() => window.fx.update({ color: "#00ff00" }));
  await restore(lab);
  await expect.poll(() => middle(lab)).toEqual([255, 255, 0, 255]);
  expect(await lab.evaluate((old) => [window.el.childElementCount, old!.isConnected], canvas)).toEqual([1, false]);
});

test("it comes back even if the browser never says it can", async ({ lab }) => {
  await addFlat(lab, "#00ff00");
  await expect.poll(() => middle(lab)).toEqual([0, 255, 0, 255]);
  await loseContext(lab);
  await lab.evaluate(() => window.fx.update({ color: "#ff0000" }));
  await expect.poll(() => middle(lab)).toEqual([255, 0, 0, 255]);
});

test("every kind of effect comes back", async ({ lab }) => {
  await lab.evaluate(() => {
    const { G, box } = window;
    const small = "width: 160px; height: 100px; float: left; color: #fff; background: #777";
    const src = "/demo-spheres.png";
    const text = box(small);
    const span = document.createElement("span");
    span.textContent = "Hi";
    text.append(span);
    G.createShaderGradient(box(small));
    G.createAurora(box(small));
    G.createDotGrid(box(small));
    G.createLiquidMetal(box(small));
    G.createParticles(box(small), { size: 4 });
    G.createWaves(box(small));
    G.createHalftoneImage(box(small), { src });
    G.createTiltCard(box(small), { src });
    G.createImageReveal(box(small), { src, revealSrc: "/demo.png" });
    G.createImageTransition(box(small), { images: [src, "/demo.png"], index: 1 });
    G.createShaderText(text, { text: "Hi" }, span);
  });
  const drawn = () =>
    lab.evaluate(() => [...document.querySelectorAll(".box")].map((b) => window.contrast(b) > 20));
  const all = Array(12).fill(true);
  all.length = await lab.evaluate(() => document.querySelectorAll(".box").length);
  await expect.poll(drawn).toEqual(all);
  await lab.evaluate(() => (window.before = [...document.querySelectorAll("canvas")]));
  await loseContext(lab);
  await restore(lab);
  await expect.poll(() => lab.evaluate(() => window.before.some((c: Element) => c.isConnected))).toBe(false);
  await expect.poll(drawn).toEqual(all);
});

test("an effect added meanwhile starts once it can", async ({ lab }) => {
  await addFlat(lab, "#00ff00");
  await expect.poll(() => middle(lab)).toEqual([0, 255, 0, 255]);
  await loseContext(lab);
  await lab.waitForTimeout(50);
  await lab.evaluate(() => {
    window.late = window.box();
    window.lateFx = window.G.createWaves(window.late);
    window.lateFx.setHover(1);
  });
  expect(await lab.evaluate(() => window.late.childElementCount)).toBe(0);
  await restore(lab);
  await expect.poll(() => lab.evaluate(() => window.contrast(window.late))).toBeGreaterThan(20);
});

test("an effect removed meanwhile stays gone", async ({ lab }) => {
  await addFlat(lab, "#00ff00");
  await expect.poll(() => middle(lab)).toEqual([0, 255, 0, 255]);
  await loseContext(lab);
  await lab.evaluate(() => window.fx.destroy());
  await restore(lab);
  await lab.waitForTimeout(1500);
  expect(await lab.evaluate(() => window.el.childElementCount)).toBe(0);
});

test("removing every effect lets the context go, quietly", async ({ lab }) => {
  await addFlat(lab, "#00ff00");
  await expect.poll(() => middle(lab)).toEqual([0, 255, 0, 255]);
  await lab.evaluate(() => window.fx.destroy());
  await lab.waitForTimeout(1600);
  expect(await lab.evaluate(() => window.contexts.filter((c) => !c.isContextLost()).length)).toBe(0);
  await addFlat(lab, "#ff0000");
  await expect.poll(() => middle(lab)).toEqual([255, 0, 0, 255]);
});

test.describe("when it keeps crashing", () => {
  test.use({ allowed: [/keeps crashing/] });

  test("it stops trying", async ({ lab }) => {
    const warnings: string[] = [];
    lab.on("console", (m) => warnings.push(m.text()));
    await addFlat(lab, "#00ff00");
    await expect.poll(() => middle(lab)).toEqual([0, 255, 0, 255]);
    for (let i = 0; i < 5; i++) {
      await expect.poll(() => lab.evaluate(() => window.contexts.filter((c) => !c.isContextLost()).length)).toBe(1);
      await lab.evaluate(() => (window.before = window.el.querySelector("canvas")));
      await loseContext(lab);
      await restore(lab);
      if (i < 4) await expect.poll(() => lab.evaluate(() => window.before.isConnected)).toBe(false);
    }
    await lab.waitForTimeout(2500);
    expect(await lab.evaluate(() => window.before.isConnected)).toBe(true);
    expect(await middle(lab), "with the last frame left up").toEqual([0, 255, 0, 255]);
    expect(warnings.filter((w) => /keeps crashing/.test(w))).toHaveLength(1);
  });
});

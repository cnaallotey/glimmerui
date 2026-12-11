import { effects } from "./effects";
import { expect, test } from "./page";

test("there really is no WebGL here", async ({ lab }) => {
  expect(await lab.evaluate(() => !!document.createElement("canvas").getContext("webgl"))).toBe(false);
});

for (const [name, options] of Object.entries(effects)) {
  test(`${name} has a fallback`, async ({ lab }) => {
    const result = await lab.evaluate(
      async ([name, options]) => {
        const el = window.box("color: rgb(1, 2, 3)");
        const text = document.createElement("span");
        text.textContent = "Glimmer";
        text.style.color = "transparent";
        if (name.endsWith("Text")) el.append(text);
        const fx = window.G[`create${name}`](el, options, text);
        fx.setPointer?.(0.5, 0.5);
        fx.setHover?.(1);
        fx.setIntensity?.(1);
        fx.update(options);
        const css = getComputedStyle(el);
        const textCss = getComputedStyle(text);
        const shown = {
          canvas: !!el.querySelector("canvas"),
          painted: css.backgroundImage !== "none" || css.backgroundColor !== "rgba(0, 0, 0, 0)",
          text: textCss.backgroundImage !== "none" || textCss.color === "rgb(1, 2, 3)",
        };
        fx.destroy();
        return { ...shown, left: el.style.background };
      },
      [name, options] as const
    );
    expect(result.canvas).toBe(false);
    expect(result.left).toBe("");
    if (name.endsWith("Text")) expect(result.text).toBe(true);
    // A trail is pure motion, so there's nothing to show instead.
    else if (name !== "CursorTrail") expect(result.painted).toBe(true);
  });
}

test("a video plays as a plain video", async ({ lab }) => {
  await lab.evaluate(() => {
    window.el = window.box();
    window.fx = window.G.createTiltCard(window.el, { src: "/demo-video.mp4" });
  });
  const video = lab.locator(".box video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBe(960);
  expect(await video.evaluate((v: HTMLVideoElement) => [v.muted, v.loop, v.paused])).toEqual([true, true, false]);
  await lab.evaluate(() => window.fx.destroy());
  await expect(video).toHaveCount(0);
});

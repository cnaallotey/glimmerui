import { expect, test } from "./page";

const moving = (lab: any) =>
  lab.evaluate(async () => {
    const prints = new Set();
    for (let i = 0; i < 4; i++) {
      prints.add(window.print(window.el));
      await new Promise((r) => setTimeout(r, 150));
    }
    return prints.size > 1;
  });

test.describe("reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  for (const [name, options] of [
    ["Plasma", {}],
    ["Clouds", {}],
    ["Waves", {}],
    ["Fireflies", {}],
    ["RainImage", { src: "/demo-alt.png" }],
    ["HalftoneImage", { src: "/demo-video.mp4" }],
  ] as const) {
    test(`${name} holds still`, async ({ lab }) => {
      await lab.evaluate(
        ([name, options]) => {
          window.el = window.box();
          window.G[`create${name}`](window.el, options);
        },
        [name, options] as const
      );
      await expect.poll(() => lab.evaluate(() => window.contrast(window.el))).toBeGreaterThan(20);
      await lab.waitForTimeout(500);
      expect(await moving(lab)).toBe(false);
    });
  }

  test("text appears at once and images swap at once", async ({ lab }) => {
    await lab.evaluate(() => {
      const wrap = window.box("color: #fff; font: 600 40px sans-serif");
      const span = document.createElement("span");
      span.textContent = "Glimmer";
      wrap.append(span);
      window.G.createDissolveText(wrap, { text: "Glimmer", duration: 30 }, span);
      window.text = wrap;
      window.el = window.box();
      window.fx = window.G.createImageTransition(window.el, { images: ["/demo.png", "/demo-alt.png"], duration: 30 });
    });
    await expect.poll(() => lab.evaluate(() => window.contrast(window.text))).toBeGreaterThan(400);
    await expect.poll(() => lab.evaluate(() => window.contrast(window.el))).toBeGreaterThan(20);
    const before = await lab.evaluate(() => window.print(window.el));
    await lab.evaluate(() => window.fx.update({ images: ["/demo.png", "/demo-alt.png"], duration: 30, index: 1 }));
    await expect.poll(() => lab.evaluate(() => window.print(window.el))).not.toBe(before);
    await lab.waitForTimeout(200);
    expect(await moving(lab)).toBe(false);
  });
});

test("video plays, pauses and stops with the effect", async ({ lab }) => {
  await lab.evaluate(() => {
    window.playing = new Set();
    const { play, pause } = HTMLVideoElement.prototype;
    HTMLVideoElement.prototype.play = function () {
      window.playing.add(this);
      return play.call(this);
    };
    HTMLVideoElement.prototype.pause = function () {
      window.playing.delete(this);
      return pause.call(this);
    };
    window.el = window.box();
    window.fx = window.G.createHalftoneImage(window.el, { src: "/demo-video.mp4" });
  });
  await expect.poll(() => lab.evaluate(() => window.contrast(window.el))).toBeGreaterThan(20);
  await expect.poll(() => moving(lab)).toBe(true);
  await lab.evaluate(() => window.fx.update({ src: "/demo-video.mp4", paused: true }));
  await lab.waitForTimeout(400);
  expect(await moving(lab)).toBe(false);
  await lab.evaluate(() => window.fx.update({ src: "/demo-video.mp4" }));
  await expect.poll(() => moving(lab)).toBe(true);
  await lab.evaluate(() => window.fx.destroy());
  expect(await lab.evaluate(() => window.playing.size)).toBe(0);
});

test("a video stops while it's off screen", async ({ lab }) => {
  await lab.evaluate(() => {
    window.el = window.box();
    document.body.style.height = "4000px";
    const { pause } = HTMLVideoElement.prototype;
    HTMLVideoElement.prototype.pause = function () {
      window.paused = (window.paused ?? 0) + 1;
      return pause.call(this);
    };
    window.G.createPixelImage(window.el, { src: "/demo-video.mp4" });
  });
  await expect.poll(() => moving(lab)).toBe(true);
  expect(await lab.evaluate(() => window.paused)).toBeUndefined();
  await lab.evaluate(() => scrollTo(0, 2000));
  await expect.poll(() => lab.evaluate(() => window.paused)).toBe(1);
});

test("ImageTransition lands on the latest index", async ({ lab }) => {
  await lab.evaluate(() => {
    window.images = ["/demo.png", "/demo-spheres.png", "/demo-alt.png"];
    window.el = window.box();
    window.fx = window.G.createImageTransition(window.el, { images: window.images, duration: 0.3 });
    window.go = (more: object) => window.fx.update({ images: window.images, duration: 0.3, ...more });
  });
  const print = () => lab.evaluate(() => window.print(window.el));
  /** What's on screen once it has stopped changing, if it isn't one of the old prints. */
  const settled = async (old: number[]) => {
    let last = 0;
    await expect
      .poll(async () => {
        const before = last;
        await lab.waitForTimeout(400);
        last = await print();
        return last === before && !old.includes(last);
      })
      .toBe(true);
    return last;
  };
  const rest: number[] = [await settled([await print()])];
  for (const index of [1, 2]) {
    await lab.evaluate((index) => window.go({ index }), index);
    rest.push(await settled(rest));
  }

  await lab.evaluate(async () => {
    for (const index of [0, 1, 2, 0]) {
      window.go({ index });
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await expect.poll(print).toBe(rest[0]);

  await lab.evaluate(() => window.go({ progress: 1 }));
  await expect.poll(print).toBe(rest[1]);
  await lab.evaluate(() => window.go({ index: 2 }));
  await expect.poll(print).toBe(rest[2]);
  await lab.evaluate(() => window.fx.update({ images: [] }));
  await lab.evaluate(() => window.fx.update({ images: ["/demo.png"], index: 9 }));
  await expect.poll(print).toBe(rest[0]);
});

test("scroll progress runs from 0 to 1, both ways of measuring", async ({ lab }) => {
  const seen = await lab.evaluate(async () => {
    document.body.style.cssText = "margin:0;padding:1000px 0 2000px";
    const short = window.box();
    const tall = window.box("height: 2100px");
    const last: Record<string, number> = {};
    window.G.trackScroll(short, (p: number) => (last.through = p));
    window.G.trackScroll(tall, (p: number) => (last.within = p), { range: "within" });
    const at = async (y: number) => {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
      return { ...last };
    };
    // The window is 700 tall. short spans 1000 to 1200 and tall 1200 to 3300.
    return [await at(0), await at(300), await at(750), await at(1200), await at(1900), await at(2600)];
  });
  expect(seen.map((s) => s.through)).toEqual([0, 0, 0.5, 1, 1, 1]);
  expect(seen.map((s) => s.within)).toEqual([0, 0, 0, 0, 0.5, 1]);
});

test("DissolveText waits until it's on screen", async ({ lab }) => {
  await lab.evaluate(() => {
    const spacer = document.createElement("div");
    spacer.style.height = "2000px";
    document.body.append(spacer);
    window.el = window.box("color: #fff; font: 600 40px sans-serif");
    const span = document.createElement("span");
    span.textContent = "Glimmer";
    window.el.append(span);
    window.G.createDissolveText(window.el, { text: "Glimmer", duration: 0.3 }, span);
  });
  await lab.waitForTimeout(800);
  expect(await lab.evaluate(() => window.contrast(window.el))).toBe(0);
  await lab.evaluate(() => scrollTo(0, 9999));
  await expect.poll(() => lab.evaluate(() => window.contrast(window.el))).toBeGreaterThan(400);
});

test("PageCurl shows what's underneath and follows the pointer", async ({ lab }) => {
  await lab.evaluate(() => {
    window.el = window.box();
    window.fx = window.G.createPageCurl(window.el, { src: "/demo-spheres.png", background: "#00ff00", corner: 0 });
  });
  await expect.poll(() => lab.evaluate(() => window.contrast(window.el))).toBeGreaterThan(20);
  await lab.waitForTimeout(900);
  const corner = () => lab.evaluate(() => window.pixel(window.el, 0.97, 0.97).slice(0, 3));
  const [r, g, b] = await corner();
  expect(Math.abs(r - g) + Math.abs(g - b), "flat: the gray floor of the picture").toBeLessThan(30);
  await lab.evaluate(() => {
    window.fx.setPointer(0.2, 0.8);
    window.fx.setHover(1);
  });
  // The green underneath, in a little shadow.
  await expect
    .poll(async () => {
      const [r, g, b] = await corner();
      return r < 10 && g > 200 && b < 10;
    })
    .toBe(true);
});

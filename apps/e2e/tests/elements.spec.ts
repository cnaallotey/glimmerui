import type { Page } from "@playwright/test";
import { effects, kebab } from "./effects";
import { expect, test, watch } from "./page";

const load = (page: Page) => page.addScriptTag({ url: "/glimmer.min.js" });
const body = (page: Page, html: string) => page.evaluate((html) => void (document.body.innerHTML = html), html);
const size = 'style="width: 300px; height: 180px"';

/** How much is drawn in a tag. */
const drawn = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const stage = document.querySelector(selector)!.shadowRoot!.getElementById("stage")!;
    return window.contrast(stage);
  }, selector);
const color = (page: Page, selector: string) =>
  page.evaluate((selector) => {
    const stage = document.querySelector(selector)!.shadowRoot!.getElementById("stage")!;
    return window.pixel(stage, 0.5, 0.97).slice(0, 3);
  }, selector);

const inner: Record<string, string> = {
  ImageTransition: '<img src="/demo.png" alt="One"><img src="/demo-alt.png" alt="Two">',
  ShaderText: "Glimmer",
  DissolveText: "Glimmer",
  ShaderButton: "<button>Go</button>",
};

for (const [name, options] of Object.entries(effects)) {
  const tag = `gl-${kebab(name)}`;
  test(`<${tag}> draws`, async ({ lab }) => {
    const attributes = Object.entries(options)
      .filter(([, v]) => typeof v !== "object")
      .map(([k, v]) => (k === "text" ? "" : `${kebab(k)}="${v}"`))
      .join(" ");
    const sized = /Text|Button|Trail/.test(name) ? 'style="font: 600 40px sans-serif; color: #f0c"' : size;
    await body(lab, `<${tag} ${attributes} ${sized}>${inner[name] ?? ""}</${tag}>`);
    await load(lab);
    await expect
      .poll(async () => {
        if (name === "CursorTrail") await lab.mouse.move(100 + Math.random() * 200, 100 + Math.random() * 200);
        return drawn(lab, tag);
      })
      .toBeGreaterThan(20);
    await lab.evaluate((tag) => document.querySelector(tag)!.remove(), tag);
    await lab.waitForTimeout(50);
  });
}

test("attributes and properties set the options, and change them live", async ({ lab }) => {
  // Waves without a swell: the bottom of the element is the third color.
  await body(lab, `<gl-waves ${size} colors="#f00, rgb(0, 255, 0), #0000ff" swell="0" speed="0"></gl-waves>`);
  await load(lab);
  const near = (rgb: number[]) =>
    expect
      .poll(async () => (await color(lab, "gl-waves")).every((v, i) => Math.abs(v - rgb[i]) < 12))
      .toBe(true);
  await near([0, 0, 255]);
  await lab.evaluate(() => document.querySelector("gl-waves")!.setAttribute("colors", "red, green, rgb(255, 0, 0)"));
  await near([255, 0, 0]);
  await lab.evaluate(() => ((document.querySelector("gl-waves") as any).colors = ["#000", "#000", "#00ff00"]));
  await near([0, 255, 0]);
  await lab.evaluate(() => ((document.querySelector("gl-waves") as any).colors = undefined));
  await near([255, 0, 0]);
});

test("values are read the way HTML means them", async ({ lab }) => {
  await body(
    lab,
    `<gl-ascii-image id="a" src="/demo.png" colored cell="7"></gl-ascii-image>
     <gl-ascii-image id="b" src="/demo.png" colored="false" cell="wide"></gl-ascii-image>
     <gl-image-reveal id="c" src="/demo.png" reveal-src="/demo-alt.png" scroll progress="0.5"></gl-image-reveal>`
  );
  await load(lab);
  const options = await lab.evaluate(() => ["a", "b", "c"].map((id) => (document.getElementById(id) as any).options));
  expect(options).toEqual([
    { src: "/demo.png", colored: true, cell: 7 },
    { src: "/demo.png", colored: false },
    { src: "/demo.png", revealSrc: "/demo-alt.png", scroll: true, progress: 0.5 },
  ]);
  expect(await lab.evaluate(() => typeof document.getElementById("c")!.scroll), "Element.scroll() is left alone").toBe("function");
});

test("properties set before the script loads are kept", async ({ lab }) => {
  await body(lab, `<gl-waves ${size}></gl-waves>`);
  await lab.evaluate(() => ((document.querySelector("gl-waves") as any).speed = 3));
  await load(lab);
  expect(await lab.evaluate(() => (document.querySelector("gl-waves") as any).options)).toEqual({ speed: 3 });
});

test("images are described to screen readers", async ({ lab }) => {
  await body(
    lab,
    `<gl-fog-image src="/demo.png" alt="A lake"></gl-fog-image>
     <gl-fog-image src="/demo.png" alt="" id="decoration"></gl-fog-image>
     <gl-image-transition>${inner.ImageTransition}</gl-image-transition>`
  );
  await load(lab);
  await expect(lab.getByRole("img", { name: "A lake" })).toHaveCount(1);
  await expect(lab.locator("#decoration")).toHaveAttribute("role", "presentation");
  await expect(lab.getByRole("img", { name: "One" })).toHaveCount(1);
  await lab.evaluate(() => document.querySelector("gl-image-transition")!.setAttribute("index", "1"));
  await expect(lab.getByRole("img", { name: "Two" })).toHaveCount(1);
});

test("a transition picks up images added later, and settles", async ({ lab }) => {
  await body(lab, `<gl-image-transition ${size}></gl-image-transition>`);
  await load(lab);
  await lab.evaluate((html) => (document.querySelector("gl-image-transition")!.innerHTML = html), inner.ImageTransition);
  await expect.poll(() => drawn(lab, "gl-image-transition")).toBeGreaterThan(20);
  const changes = await lab.evaluate(async () => {
    let count = 0;
    const observer = new MutationObserver((list) => (count += list.length));
    observer.observe(document.querySelector("gl-image-transition")!, { attributes: true });
    await new Promise((r) => setTimeout(r, 500));
    return count;
  });
  expect(changes).toBe(0);
});

test("a button inside stays a real button", async ({ lab }) => {
  await body(lab, `<gl-shader-button><button onclick="window.clicked = true">Go</button></gl-shader-button>`);
  await load(lab);
  await expect.poll(() => drawn(lab, "gl-shader-button")).toBeGreaterThan(20);
  await lab.keyboard.press("Tab");
  expect(await lab.evaluate(() => document.activeElement!.tagName)).toBe("BUTTON");
  await lab.keyboard.press("Enter");
  expect(await lab.evaluate(() => window.clicked)).toBe(true);
});

test("text tags show their own words, whatever the HTML's spacing", async ({ lab }) => {
  await body(lab, `<h1 style="font: 600 40px sans-serif"><gl-shader-text>\n     Ship\n faster\n   </gl-shader-text></h1>`);
  await load(lab);
  const shown = () => lab.evaluate(() => document.querySelector("gl-shader-text")!.shadowRoot!.getElementById("text")!.textContent);
  await expect.poll(shown).toBe("Ship\n faster");
  await lab.evaluate(() => (document.querySelector("gl-shader-text")!.textContent = "Ship it"));
  await expect.poll(shown).toBe("Ship it");
});

test("moving a tag keeps its effect; removing it ends it", async ({ lab }) => {
  await body(lab, `<div id="a"><gl-waves ${size}></gl-waves></div><div id="b"></div>`);
  await load(lab);
  await expect.poll(() => drawn(lab, "gl-waves")).toBeGreaterThan(20);
  const kept = await lab.evaluate(async () => {
    const tag = document.querySelector("gl-waves") as any;
    const before = tag.controller;
    document.getElementById("b")!.append(tag);
    await new Promise((r) => setTimeout(r, 50));
    const moved = tag.controller === before;
    tag.remove();
    await new Promise((r) => setTimeout(r, 50));
    const ended = tag.controller === undefined;
    document.getElementById("a")!.append(tag);
    await new Promise((r) => setTimeout(r, 50));
    return [moved, ended, tag.controller !== undefined];
  });
  expect(kept).toEqual([true, true, true]);
});

test("the script works from the head, before the page is parsed", async ({ page }) => {
  const problems = watch(page);
  await page.route("**/head.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><head><script src="/glimmer.min.js"></script></head>
        <gl-aurora style="height: 200px"><h1>Night shift</h1></gl-aurora>
        <gl-image-transition style="height: 200px">${inner.ImageTransition}</gl-image-transition>`,
    })
  );
  await page.goto("/head.html");
  for (const tag of ["gl-aurora", "gl-image-transition"]) {
    await expect
      .poll(() => page.evaluate((tag) => document.querySelector(tag)!.shadowRoot!.querySelectorAll("canvas").length, tag))
      .toBe(1);
  }
  await expect(page.getByRole("heading", { name: "Night shift" })).toBeVisible();
  expect(problems).toEqual([]);
});

import { expect, test } from "./page";

const flat = `
  precision highp float;
  uniform vec3 uColor;
  void main() { gl_FragColor = vec4(uColor, 1.0); }
`;
const add = (lab: any, color: string) =>
  lab.evaluate(
    ([fragment, color]: string[]) => {
      window.wrap ??= document.body.appendChild(document.createElement("section"));
      window.el = window.box();
      window.wrap.append(window.el);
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
const set = (lab: any, color: string) => lab.evaluate((color: string) => window.fx.update({ color }), color);
const shown = (lab: any) => lab.evaluate(() => window.pixel(window.el).slice(0, 3));
const style = (lab: any, css: string) => lab.addStyleTag({ content: css });

test("takes any CSS color", async ({ lab }) => {
  await add(lab, "#ff8000");
  const cases: [string, number[]][] = [
    ["#ff8000", [255, 128, 0]],
    ["#f80", [255, 136, 0]],
    ["rebeccapurple", [102, 51, 153]],
    ["rgb(10 20 30)", [10, 20, 30]],
    ["rgba(10, 20, 30, 0.5)", [10, 20, 30]],
    ["hsl(120 100% 50%)", [0, 255, 0]],
    ["color-mix(in srgb, red, blue)", [128, 0, 128]],
    ["oklch(0.6279 0.2577 29.23)", [255, 0, 0]],
  ];
  for (const [css, rgb] of cases) {
    await set(lab, css);
    await expect
      .poll(async () => {
        const got = await shown(lab);
        return got.every((v: number, i: number) => Math.abs(v - rgb[i]) <= 2) || `${css} gave ${got}`;
      })
      .toBe(true);
  }
});

test("follows a variable on the page", async ({ lab }) => {
  await style(lab, ":root { --brand: #ff0000 }");
  await add(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.evaluate(() => document.documentElement.style.setProperty("--brand", "#00ff00"));
  await expect.poll(() => shown(lab)).toEqual([0, 255, 0]);
});

test("follows a theme class on any ancestor", async ({ lab }) => {
  await style(lab, "section { --brand: #ff0000 } section.dark { --brand: #0000ff }");
  await add(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.evaluate(() => window.wrap.classList.add("dark"));
  await expect.poll(() => shown(lab)).toEqual([0, 0, 255]);
});

test("follows the system's dark mode", async ({ lab }) => {
  await style(lab, ":root { color-scheme: light dark }");
  await lab.emulateMedia({ colorScheme: "light" });
  await add(lab, "light-dark(#ffffff, #101010)");
  await expect.poll(() => shown(lab)).toEqual([255, 255, 255]);
  await lab.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => shown(lab)).toEqual([16, 16, 16]);
});

test("follows currentColor", async ({ lab }) => {
  await style(lab, "section { color: #ff0000 } section:hover { color: #00ff00 }");
  await add(lab, "currentColor");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.hover("section");
  await expect.poll(() => shown(lab)).toEqual([0, 255, 0]);
});

test("still follows when the page turns every transition off", async ({ lab }) => {
  await style(
    lab,
    ":root { --brand: #ff0000 } *, ::before, ::after { transition: none !important; transition-duration: 0.01ms !important }"
  );
  await add(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.evaluate(() => document.documentElement.style.setProperty("--brand", "#00ff00"));
  await expect.poll(() => shown(lab)).toEqual([0, 255, 0]);
});

test("catches up on a change made while hidden", async ({ lab }) => {
  await style(lab, ":root { --brand: #ff0000 }");
  await add(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.evaluate(() => (window.wrap.style.display = "none"));
  await lab.waitForTimeout(200);
  await lab.evaluate(() => document.documentElement.style.setProperty("--brand", "#0000ff"));
  await lab.waitForTimeout(200);
  await lab.evaluate(() => (window.wrap.style.display = ""));
  await expect.poll(() => shown(lab)).toEqual([0, 0, 255]);
});

test("follows with reduced motion too", async ({ lab }) => {
  await lab.emulateMedia({ reducedMotion: "reduce" });
  await style(lab, ":root { --brand: #ff0000 }");
  await add(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.evaluate(() => document.documentElement.style.setProperty("--brand", "#00ff00"));
  await expect.poll(() => shown(lab)).toEqual([0, 255, 0]);
});

test("switches between hex and variables, and leaves nothing behind", async ({ lab }) => {
  await style(lab, ":root { --brand: #ff0000 }");
  await add(lab, "#0000ff");
  const spans = () => lab.evaluate(() => window.el.querySelectorAll("span").length);
  expect(await spans(), "hex needs no helper element").toBe(0);
  await set(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  expect(await spans()).toBe(1);
  await set(lab, "#00ff00");
  await expect.poll(() => shown(lab)).toEqual([0, 255, 0]);
  expect(await spans()).toBe(0);
  await set(lab, "var(--brand)");
  await lab.evaluate(() => window.fx.destroy());
  expect(await lab.evaluate(() => window.el.childElementCount)).toBe(0);
});

test("the page never hears the helper's transitions", async ({ lab }) => {
  await style(lab, ":root { --brand: #ff0000 }");
  await lab.evaluate(() => {
    window.heard = [];
    for (const type of ["transitionrun", "transitionstart", "transitionend", "transitioncancel"]) {
      document.addEventListener(type, () => window.heard.push(type));
    }
  });
  await add(lab, "var(--brand)");
  await expect.poll(() => shown(lab)).toEqual([255, 0, 0]);
  await lab.evaluate(() => document.documentElement.style.setProperty("--brand", "#00ff00"));
  await expect.poll(() => shown(lab)).toEqual([0, 255, 0]);
  expect(await lab.evaluate(() => window.heard)).toEqual([]);
});

test.describe("a value that isn't a color", () => {
  test.use({ allowed: [/isn't a CSS color/] });

  test("is black, with a warning", async ({ lab }) => {
    const warned = lab.waitForEvent("console", (m) => /"nonsense" isn't a CSS color/.test(m.text()));
    await add(lab, "nonsense");
    await warned;
    await expect.poll(() => shown(lab)).toEqual([0, 0, 0]);
  });
});

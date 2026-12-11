import { readFileSync } from "node:fs";
import { builders, effects, kebab } from "./effects";
import { expect, test } from "./page";

const names = Object.keys(effects).sort();
const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), "utf8");

test("every package has every effect", async ({ lab }) => {
  const created = await lab.evaluate(() => Object.keys(window.G).filter((k) => k.startsWith("create")));
  expect(created.map((k) => k.slice(6)).filter((n) => !builders.includes(n)).sort()).toEqual(names);

  const exported = (path: string, pattern: RegExp) =>
    [...read(path).matchAll(pattern)].map((m) => m[1]).filter((n) => effects[n]).sort();
  expect(exported("packages/react/src/index.ts", /export \{ (\w+) \}/g)).toEqual(names);
  expect(exported("packages/vue/src/index.ts", /default as (\w+)/g)).toEqual(names);
  expect(exported("packages/svelte/src/lib/index.ts", /default as (\w+)/g)).toEqual(names);
  expect(exported("packages/nuxt/src/module.ts", /^ {2}"(\w+)",$/gm)).toEqual(names);

  const tags = [...read("packages/elements/src/tags.ts").matchAll(/^ {2}"gl-([\w-]+)":/gm)].map((m) => m[1]);
  expect(tags.sort()).toEqual(names.map(kebab).sort());

  const pages = names.filter((n) => {
    try {
      return !read(`apps/site/src/content/docs/docs/components/${kebab(n)}.mdx`);
    } catch {
      return true;
    }
  });
  expect(pages, "effects without a docs page").toEqual([]);
});

for (const [name, options] of Object.entries(effects)) {
  test(`${name} draws, updates and cleans up`, async ({ lab }) => {
    await lab.evaluate(
      ([name, options]) => {
        const el = window.box("background: #777; color: #fff; font: 600 40px sans-serif");
        // Text effects draw over the real text.
        const text = document.createElement("span");
        if (name.endsWith("Text")) {
          text.textContent = "Glimmer";
          el.append(text);
        }
        window.el = el;
        window.kids = el.childElementCount;
        window.style = el.getAttribute("style");
        window.fx = window.G[`create${name}`](el, options, text);
      },
      [name, options] as const
    );
    if (name === "CursorTrail") {
      for (let i = 0; i < 12; i++) await lab.mouse.move(40 + i * 16, 100);
    }
    await expect
      .poll(async () => {
        if (name === "CursorTrail") await lab.mouse.move(100 + Math.random() * 100, 60 + Math.random() * 90);
        return lab.evaluate(() => window.contrast(window.el));
      })
      .toBeGreaterThan(20);

    const left = await lab.evaluate(async (options) => {
      const { fx, el } = window;
      fx.setPointer?.(0.3, 0.6);
      fx.setHover?.(1);
      fx.setIntensity?.(1);
      fx.drop?.(0.5, 0.5);
      await new Promise((r) => setTimeout(r, 200));
      fx.update({ ...options, speed: 0.5 });
      await new Promise((r) => setTimeout(r, 100));
      fx.destroy();
      return { kids: el.childElementCount - window.kids, restyled: el.getAttribute("style") !== window.style };
    }, options);
    expect(left).toEqual({ kids: 0, restyled: false });
  });
}

test("many effects share one WebGL context", async ({ lab }) => {
  await lab.evaluate(() => {
    for (let i = 0; i < 24; i++) window.G.createShaderGradient(window.box("width: 100px; height: 60px; float: left"));
  });
  await lab.waitForTimeout(500);
  expect(await lab.evaluate(() => window.contexts.filter((c) => !c.isContextLost()).length)).toBe(1);
  const drawn = await lab.evaluate(() => [...document.querySelectorAll(".box")].filter((b) => window.contrast(b) > 20).length);
  expect(drawn).toBe(24);
});

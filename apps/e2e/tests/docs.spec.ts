import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { watch } from "./page";

const site = new URL("../../site/", import.meta.url);
const base = /const base = "([^"]*)"/.exec(readFileSync(new URL("astro.config.mjs", site), "utf8"))![1].replace(/\/$/, "");
const url = (path: string) => `http://localhost:4505${base}${path}`;

const components = readdirSync(new URL("src/content/docs/docs/components/", site)).map((f) => f.replace(".mdx", ""));

for (const slug of components) {
  test(`${slug}: its demo draws, on a phone too`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    const problems = watch(page);
    await page.goto(url(`/docs/components/${slug}/`));
    const demo = page.locator(".demo").first();
    await demo.scrollIntoViewIfNeeded();
    // Its code appears once it's running.
    await expect(demo.locator(".demo-code code")).not.toBeEmpty();
    // The trail starts switched off.
    if (slug !== "cursor-trail") await expect.poll(() => demo.locator("canvas").count()).toBeGreaterThan(0);
    const wider = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(wider, "wider than the screen").toBeLessThanOrEqual(0);
    expect(problems).toEqual([]);
  });
}

test("the landing page lists every component, and adapts to the chosen stack", async ({ page }) => {
  const problems = watch(page);
  await page.goto(url("/"));
  for (const slug of components) await expect(page.locator(`#c-${slug}`)).toHaveCount(1);
  for (const [stack, code] of Object.entries({ svelte: "@glimmerui/svelte", html: "@glimmerui/elements", vue: "@glimmerui/vue" })) {
    await page.locator(`input[name=stack][value=${stack}]`).check({ force: true });
    await expect(page.locator(`code[data-for=${stack}]`).first()).toBeVisible();
    await expect(page.locator(`code[data-for=${stack}]`).first()).toContainText(code);
    await expect(page.locator(`[data-for]:visible`).filter({ hasText: "@glimmerui/react" })).toHaveCount(0);
  }
  expect(problems).toEqual([]);
});

import { expect, test as base } from "@playwright/test";
import { watch } from "./page";

// These pages start every effect at once, which takes a while without a
// graphics card. A small window makes for less to draw.
base.use({ viewport: { width: 480, height: 420 } });

const apps = { React: 4501, Vue: 4502, Svelte: 4503, Nuxt: 4504 };

for (const [name, port] of Object.entries(apps)) {
  base(`${name}: every component draws`, async ({ page }) => {
    base.setTimeout(300_000);
    const problems = watch(page);
    await page.goto(`http://localhost:${port}/`);
    await expect.poll(() => page.locator("canvas").count(), { timeout: 120_000 }).toBeGreaterThan(45);

    const blank = await page.evaluate(async () => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const blank: string[] = [];
      for (const canvas of document.querySelectorAll("canvas")) {
        // The cursor trail has nothing to draw until the mouse moves.
        if (getComputedStyle(canvas.parentElement!).position === "fixed") continue;
        canvas.scrollIntoView({ block: "center" });
        let spread = 0;
        for (let i = 0; i < 25 && spread < 25; i++) {
          await wait(150);
          const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
          let min = Infinity;
          let max = -Infinity;
          for (let j = 0; j < data.length; j += 4 * 53) {
            const v = ((data[j] + data[j + 1] + data[j + 2]) * data[j + 3]) / 255;
            min = Math.min(min, v);
            max = Math.max(max, v);
          }
          spread = max - min;
        }
        if (spread < 25) blank.push(canvas.parentElement!.parentElement!.outerHTML.slice(0, 120));
      }
      return blank;
    });
    expect(blank).toEqual([]);
    expect(problems).toEqual([]);
  });

  base(`${name}: hover, index and scroll reach the effects`, async ({ page }) => {
    base.setTimeout(240_000);
    await page.goto(`http://localhost:${port}/`);
    const mosaic = page.getByRole("img", { name: "Spheres as a mosaic" });
    await mosaic.waitFor({ timeout: 120_000 });
    await mosaic.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const shot = () => mosaic.locator("canvas").evaluate((c: HTMLCanvasElement) => c.toDataURL());
    const rest = await shot();
    await mosaic.hover();
    await expect.poll(shot).not.toBe(rest);

    const next = page.getByRole("button", { name: /next/i }).first();
    const slide = page.locator("[role=img]", { has: page.getByRole("button", { name: /next/i }) }).first();
    await expect(slide).toHaveAttribute("aria-label", "Cool test pattern");
    await next.click();
    await expect(slide).toHaveAttribute("aria-label", "Spheres");

    const story = page.locator("section").last();
    await story.evaluate((el) => el.scrollIntoView({ block: "end" }));
    await expect(story.locator("[role=img]")).toHaveAttribute("aria-label", "Warm test pattern");
  });
}

base("Nuxt renders on the server", async ({ request }) => {
  const html = await (await request.get(`http://localhost:${apps.Nuxt}/`)).text();
  expect(html).toContain("<title>Glimmer Nuxt playground</title>");
  expect(html).not.toContain("Internal Server Error");
});

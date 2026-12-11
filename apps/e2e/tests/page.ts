import { test as base, expect, type Page } from "@playwright/test";

declare global {
  interface Window {
    G: any;
    box(style?: string): HTMLElement;
    pixel(el: Element, x?: number, y?: number): number[];
    print(el: Element): number;
    contrast(el: Element): number;
    contexts: (WebGLRenderingContext & { glimmerLose?: WEBGL_lose_context | null })[];
    [key: string]: any;
  }
}

/** A page with window.G ready. Fails the test if the page logs anything unexpected. */
export const test = base.extend<{ lab: Page; allowed: RegExp[] }>({
  // Console messages a test expects.
  allowed: [async ({}, use) => use([]), { option: true }],
  lab: async ({ page, allowed }, use) => {
    const problems = watch(page, allowed);
    // Remembers the WebGL contexts the page makes, so tests can take one away.
    await page.addInitScript(() => {
      window.contexts = [];
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: any[]) {
        const context = (original as any).call(this, type, ...rest);
        if (context && type.startsWith("webgl") && !window.contexts.includes(context)) {
          context.glimmerLose = context.getExtension("WEBGL_lose_context");
          window.contexts.push(context);
        }
        return context;
      } as any;
    });
    await page.goto("/");
    await page.waitForFunction(() => window.G);
    await use(page);
    expect(problems, "console errors and warnings").toEqual([]);
  },
});

/** Collects a page's errors and warnings. */
export function watch(page: Page, allowed: RegExp[] = []): string[] {
  const problems: string[] = [];
  const add = (text: string) => {
    if (![...allowed, /favicon|GPU stall|willReadFrequently|Failed to load resource/].some((re) => re.test(text))) {
      problems.push(text);
    }
  };
  page.on("pageerror", (e) => add(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") add(m.text());
  });
  return problems;
}

/** Takes away the context that effects draw with. */
export const loseContext = (page: Page) =>
  page.evaluate(() => {
    const live = window.contexts.filter((c) => !c.isContextLost());
    live.forEach((c) => c.glimmerLose?.loseContext());
    window.taken = live;
    return live.length;
  });

/** Gives it back, the way a browser does. */
export async function restoreContext(page: Page) {
  // Only allowed once the page has heard that it's gone.
  await page.waitForTimeout(100);
  await page.evaluate(() => window.taken.forEach((c: any) => c.glimmerLose.restoreContext()));
}

export { expect };

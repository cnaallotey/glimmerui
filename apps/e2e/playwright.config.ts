import { defineConfig } from "@playwright/test";

// Runs in the Chrome that's already installed. On a machine with no graphics
// card, such as a CI runner, it draws with the processor instead.
const software = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const ci = !!process.env.CI;

const preview = (app: string, port: number) => ({
  command: `pnpm --filter ${app} preview --port ${port} --strictPort`,
  port,
  reuseExistingServer: !ci,
});

export default defineConfig({
  testDir: "tests",
  timeout: 120_000,
  expect: { timeout: 20_000 },
  fullyParallel: true,
  workers: 2,
  retries: ci ? 1 : 0,
  reporter: ci ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4500",
    channel: "chrome",
    viewport: { width: 900, height: 700 },
    trace: "off",
  },
  projects: [
    { name: "webgl", testIgnore: /no-webgl/, use: { launchOptions: { args: ci ? software : [] } } },
    { name: "no-webgl", testMatch: /no-webgl/, use: { launchOptions: { args: ["--disable-3d-apis"] } } },
  ],
  // Everything has to be built first: pnpm build.
  webServer: [
    preview("e2e", 4500),
    preview("react-playground", 4501),
    preview("vue-playground", 4502),
    preview("svelte-playground", 4503),
    { ...preview("site", 4505), command: "node serve-site.mjs 4505" },
    {
      command: "node ../nuxt-playground/.output/server/index.mjs",
      env: { PORT: "4504" },
      port: 4504,
      reuseExistingServer: !ci,
    },
  ],
});

import { defineConfig } from "tsup";

export default defineConfig([
  // For bundlers: the core stays a dependency.
  {
    entry: ["src/index.ts"],
    format: ["esm"],
    dts: true,
    clean: true,
  },
  // For a <script> tag: everything in one file.
  {
    entry: { "glimmer.min": "src/index.ts" },
    format: ["iife"],
    outExtension: () => ({ js: ".js" }),
    globalName: "Glimmer",
    noExternal: [/.*/],
    platform: "browser",
    // Browsers have no process, which Motion checks for development mode.
    define: { "process.env.NODE_ENV": '"production"' },
    minify: true,
    target: "es2020",
  },
]);

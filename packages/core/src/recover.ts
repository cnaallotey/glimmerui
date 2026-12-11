import { isContextLost, onContextReset } from "./stage";

interface Controller<O> {
  update(options: O): void;
  destroy(): void;
}

/** Inputs that a rebuilt effect should still have. */
const INPUTS = ["setPointer", "setHover", "setIntensity"];
/** Passed through, but not repeated. */
const ACTIONS = ["drop"];

/**
 * Runs an effect so that it survives the loss of the WebGL context: it's built
 * again, with its latest options and inputs, once a new context can be made.
 */
export function recoverable<O, C extends Controller<O>>(options: O, build: (options: O) => C): C {
  let latest = options;
  const inputs = new Map<string, unknown[]>();
  // Started while the context is lost, an effect waits for the new one.
  let current: any = isContextLost() ? null : build(options);

  const stop = onContextReset(() => {
    const old = current;
    current = build(latest);
    for (const [name, args] of inputs) current[name](...args);
    // Last, so there's always a canvas on screen.
    old?.destroy();
  });

  const controller: any = {
    update(next: O) {
      latest = next;
      current?.update(next);
    },
    destroy() {
      stop();
      current?.destroy();
      current = null;
    },
  };
  for (const name of [...INPUTS, ...ACTIONS]) {
    if (current && !(name in current)) continue;
    controller[name] = (...args: unknown[]) => {
      if (INPUTS.includes(name)) inputs.set(name, args);
      current?.[name]?.(...args);
    };
  }
  return controller;
}

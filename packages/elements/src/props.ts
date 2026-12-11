// How a tag's attributes become an effect's options.

export type PropKind = "number" | "string" | "boolean" | "list";
export type Props = Record<string, PropKind>;

/** maxTilt becomes max-tilt. */
export const toAttribute = (prop: string) => prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Splits on commas that aren't inside parentheses, so rgb(1, 2, 3) stays whole. */
export const splitList = (value: string) =>
  value
    .split(/,(?![^(]*\))/)
    .map((item) => item.trim())
    .filter(Boolean);

/** An attribute's value as an option. Anything unusable is undefined, which means the default. */
export function parseAttribute(kind: PropKind, value: string | null): unknown {
  if (value === null) return undefined;
  switch (kind) {
    case "boolean":
      // Present means true, as in HTML. "false" is allowed, for templates that print it.
      return value !== "false";
    case "number": {
      const n = value.trim() === "" ? NaN : Number(value);
      return Number.isFinite(n) ? n : undefined;
    }
    case "list": {
      const items = splitList(value);
      return items.length ? items : undefined;
    }
    case "string":
      return value === "" ? undefined : value;
  }
}

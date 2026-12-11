import { defineTag } from "./element";
import { tags } from "./tags";

// Importing this defines every tag.
for (const [name, spec] of Object.entries(tags)) defineTag(name, spec);

/** The names of every tag, such as "gl-aurora". */
export const tagNames: string[] = Object.keys(tags);

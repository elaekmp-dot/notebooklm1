import type { Source } from "./types";

const MAX_CONTEXT_CHARS = 600_000;

export function buildSourcesContext(sources: Source[]): string {
  const blocks = sources.map(
    (s, i) => `<source index="${i + 1}" title="${s.title.replace(/"/g, "'")}">\n${s.content}\n</source>`,
  );
  let joined = blocks.join("\n\n");
  if (joined.length > MAX_CONTEXT_CHARS) {
    joined = joined.slice(0, MAX_CONTEXT_CHARS) + "\n\n[...sources truncated...]";
  }
  return joined;
}

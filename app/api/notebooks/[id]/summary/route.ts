import { NextRequest } from "next/server";
import { anthropic, CHAT_MODEL } from "@/lib/anthropic";
import { buildSourcesContext } from "@/lib/context";
import { getNotebook, setSummary } from "@/lib/store";

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notebook = getNotebook(id);
  if (!notebook) return new Response("Notebook not found", { status: 404 });
  if (notebook.sources.length === 0) {
    return new Response("Upload at least one source before generating a summary", { status: 400 });
  }

  const system = `You are a research assistant embedded in a notebook app. Write a well-organized summary of the sources below for someone who hasn't read them. Use markdown headings and bullet points. Cite sources inline with their bracketed index, e.g. [1], [2].\n\n<sources>\n${buildSourcesContext(notebook.sources)}\n</sources>`;

  const stream = anthropic.messages.stream({
    model: CHAT_MODEL,
    max_tokens: 8192,
    thinking: { type: "adaptive" },
    system,
    messages: [{ role: "user", content: "Summarize these sources." }],
  });

  let full = "";
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      stream.on("text", (delta) => {
        full += delta;
        controller.enqueue(encoder.encode(delta));
      });
      try {
        await stream.finalMessage();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        controller.enqueue(encoder.encode(`\n\n[Error: ${message}]`));
        controller.close();
        return;
      }
      setSummary(id, full);
      controller.close();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

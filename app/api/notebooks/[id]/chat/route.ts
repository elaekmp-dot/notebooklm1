import { randomUUID } from "crypto";
import { NextRequest } from "next/server";
import { anthropic, CHAT_MODEL } from "@/lib/anthropic";
import { buildSourcesContext } from "@/lib/context";
import { addMessage, getNotebook } from "@/lib/store";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notebook = getNotebook(id);
  if (!notebook) return new Response("Notebook not found", { status: 404 });

  const { question } = await req.json();
  if (typeof question !== "string" || !question.trim()) {
    return new Response("Missing question", { status: 400 });
  }

  const userMessage = { id: randomUUID(), role: "user" as const, content: question, createdAt: new Date().toISOString() };
  addMessage(id, userMessage);

  const history = notebook.messages.map((m) => ({ role: m.role, content: m.content }));

  const system =
    notebook.sources.length > 0
      ? `You are a research assistant embedded in a notebook app. Answer the user's question using ONLY the sources below — do not use outside knowledge. Cite sources inline with their bracketed index, e.g. [1], [2], matching the source they came from. If the sources don't contain enough information to answer, say so plainly instead of guessing.\n\n<sources>\n${buildSourcesContext(notebook.sources)}\n</sources>`
      : `You are a research assistant embedded in a notebook app. No sources have been uploaded yet. Tell the user to upload a source before you can answer questions grounded in their material.`;

  const stream = anthropic.messages.stream({
    model: CHAT_MODEL,
    max_tokens: 8192,
    thinking: { type: "adaptive" },
    system,
    messages: [...history, { role: "user", content: question }],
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
        full += `\n\n[Error: ${message}]`;
        controller.enqueue(encoder.encode(`\n\n[Error: ${message}]`));
      }
      addMessage(id, {
        id: randomUUID(),
        role: "assistant",
        content: full,
        createdAt: new Date().toISOString(),
      });
      controller.close();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

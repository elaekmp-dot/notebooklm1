import { NextRequest, NextResponse } from "next/server";
import { addSource, getNotebook } from "@/lib/store";
import { extractPdfText } from "@/lib/pdf";

const MAX_SOURCE_CHARS = 400_000;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notebook = getNotebook(id);
  if (!notebook) return NextResponse.json({ error: "Notebook not found" }, { status: 404 });

  const contentType = req.headers.get("content-type") || "";

  let title: string;
  let content: string;

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file" }, { status: 400 });
    }
    title = (form.get("title") as string) || file.name;
    const buffer = Buffer.from(await file.arrayBuffer());
    if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      content = await extractPdfText(buffer);
    } else {
      content = buffer.toString("utf-8");
    }
  } else {
    const body = await req.json();
    if (typeof body.content !== "string" || !body.content.trim()) {
      return NextResponse.json({ error: "Missing content" }, { status: 400 });
    }
    title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : "Untitled source";
    content = body.content;
  }

  content = content.trim().slice(0, MAX_SOURCE_CHARS);
  if (!content) {
    return NextResponse.json({ error: "No extractable text found" }, { status: 400 });
  }

  const source = addSource(id, title, content);
  return NextResponse.json(source, { status: 201 });
}

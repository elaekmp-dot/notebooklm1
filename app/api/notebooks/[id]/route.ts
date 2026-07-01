import { NextRequest, NextResponse } from "next/server";
import { deleteNotebook, getNotebook } from "@/lib/store";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notebook = getNotebook(id);
  if (!notebook) return NextResponse.json({ error: "Notebook not found" }, { status: 404 });
  return NextResponse.json(notebook);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  deleteNotebook(id);
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { createNotebook, listNotebooks } from "@/lib/store";

export async function GET() {
  return NextResponse.json(listNotebooks());
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : "Untitled notebook";
  const notebook = createNotebook(title);
  return NextResponse.json(notebook, { status: 201 });
}

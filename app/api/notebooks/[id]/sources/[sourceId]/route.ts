import { NextRequest, NextResponse } from "next/server";
import { deleteSource } from "@/lib/store";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; sourceId: string }> },
) {
  const { id, sourceId } = await params;
  deleteSource(id, sourceId);
  return NextResponse.json({ ok: true });
}

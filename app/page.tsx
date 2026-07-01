"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Notebook } from "@/lib/types";

export default function Home() {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetch("/api/notebooks")
      .then((r) => r.json())
      .then((data) => setNotebooks(data))
      .finally(() => setLoading(false));
  }, []);

  async function createNotebook(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/notebooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title || "Untitled notebook" }),
      });
      const notebook = await res.json();
      window.location.href = `/notebook/${notebook.id}`;
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="flex flex-1 justify-center bg-zinc-50 dark:bg-black">
      <main className="w-full max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Notebooks</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          Upload sources, then chat and get summaries grounded in your own material.
        </p>

        <form onSubmit={createNotebook} className="mt-8 flex gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="New notebook title"
            className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            type="submit"
            disabled={creating}
            className="rounded-lg bg-black px-4 py-2 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
          >
            {creating ? "Creating…" : "Create"}
          </button>
        </form>

        <div className="mt-10 space-y-3">
          {loading && <p className="text-zinc-500">Loading…</p>}
          {!loading && notebooks.length === 0 && (
            <p className="text-zinc-500">No notebooks yet. Create one above.</p>
          )}
          {notebooks.map((nb) => (
            <Link
              key={nb.id}
              href={`/notebook/${nb.id}`}
              className="block rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
            >
              <div className="font-medium">{nb.title}</div>
              <div className="mt-1 text-sm text-zinc-500">
                {nb.sources.length} source{nb.sources.length === 1 ? "" : "s"}
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}

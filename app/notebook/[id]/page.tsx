"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import type { ChatMessage, Notebook } from "@/lib/types";

export default function NotebookPage() {
  const { id } = useParams<{ id: string }>();
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loading, setLoading] = useState(true);

  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteContent, setPasteContent] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [question, setQuestion] = useState("");
  const [streamingAnswer, setStreamingAnswer] = useState("");
  const [asking, setAsking] = useState(false);

  const [summarizing, setSummarizing] = useState(false);
  const [streamingSummary, setStreamingSummary] = useState("");

  const chatEndRef = useRef<HTMLDivElement>(null);

  async function refresh() {
    const res = await fetch(`/api/notebooks/${id}`);
    if (res.ok) setNotebook(await res.json());
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      await refresh();
      if (!cancelled) setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [notebook?.messages.length, streamingAnswer]);

  async function uploadPastedText(e: React.FormEvent) {
    e.preventDefault();
    if (!pasteContent.trim()) return;
    setUploading(true);
    try {
      await fetch(`/api/notebooks/${id}/sources`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: pasteTitle, content: pasteContent }),
      });
      setPasteTitle("");
      setPasteContent("");
      await refresh();
    } finally {
      setUploading(false);
    }
  }

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      await fetch(`/api/notebooks/${id}/sources`, { method: "POST", body: form });
      await refresh();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function deleteSource(sourceId: string) {
    await fetch(`/api/notebooks/${id}/sources/${sourceId}`, { method: "DELETE" });
    await refresh();
  }

  async function askQuestion(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setQuestion("");
    setAsking(true);
    setStreamingAnswer("");

    setNotebook((nb) =>
      nb
        ? {
            ...nb,
            messages: [
              ...nb.messages,
              { id: "pending-user", role: "user", content: q, createdAt: new Date().toISOString() } as ChatMessage,
            ],
          }
        : nb,
    );

    try {
      const res = await fetch(`/api/notebooks/${id}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setStreamingAnswer(acc);
      }
    } finally {
      setAsking(false);
      setStreamingAnswer("");
      await refresh();
    }
  }

  async function generateSummary() {
    setSummarizing(true);
    setStreamingSummary("");
    try {
      const res = await fetch(`/api/notebooks/${id}/summary`, { method: "POST" });
      if (!res.body) return;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setStreamingSummary(acc);
      }
    } finally {
      setSummarizing(false);
      await refresh();
    }
  }

  if (loading) return <div className="p-8 text-zinc-500">Loading…</div>;
  if (!notebook) return <div className="p-8 text-zinc-500">Notebook not found.</div>;

  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
        <Link href="/" className="text-sm text-zinc-500 hover:underline">
          ← Notebooks
        </Link>
        <h1 className="mt-1 text-xl font-semibold">{notebook.title}</h1>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-80 shrink-0 overflow-y-auto border-r border-zinc-200 p-4 dark:border-zinc-800">
          <h2 className="font-medium">Sources</h2>

          <div className="mt-3 space-y-2">
            {notebook.sources.length === 0 && (
              <p className="text-sm text-zinc-500">No sources yet.</p>
            )}
            {notebook.sources.map((s) => (
              <div
                key={s.id}
                className="flex items-start justify-between gap-2 rounded-md border border-zinc-200 p-2 text-sm dark:border-zinc-800"
              >
                <span className="line-clamp-2">{s.title}</span>
                <button
                  onClick={() => deleteSource(s.id)}
                  className="shrink-0 text-zinc-400 hover:text-red-500"
                  title="Remove source"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium">Upload a file (.pdf, .txt, .md)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,text/plain,application/pdf"
              onChange={uploadFile}
              disabled={uploading}
              className="mt-2 block w-full text-sm"
            />
          </div>

          <form onSubmit={uploadPastedText} className="mt-6 space-y-2">
            <label className="block text-sm font-medium">Or paste text</label>
            <input
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Source title"
              className="w-full rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <textarea
              value={pasteContent}
              onChange={(e) => setPasteContent(e.target.value)}
              placeholder="Paste text here…"
              rows={5}
              className="w-full rounded-md border border-zinc-300 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
            />
            <button
              type="submit"
              disabled={uploading || !pasteContent.trim()}
              className="w-full rounded-md bg-black px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
            >
              {uploading ? "Adding…" : "Add source"}
            </button>
          </form>
        </aside>

        <main className="flex flex-1 flex-col overflow-hidden">
          <section className="border-b border-zinc-200 p-4 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Summary</h2>
              <button
                onClick={generateSummary}
                disabled={summarizing || notebook.sources.length === 0}
                className="rounded-md border border-zinc-300 px-3 py-1 text-sm disabled:opacity-50 dark:border-zinc-700"
              >
                {summarizing ? "Generating…" : "Generate summary"}
              </button>
            </div>
            <div className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
              {streamingSummary || notebook.summary || (
                <span className="text-zinc-400">No summary yet.</span>
              )}
            </div>
          </section>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {notebook.messages.map((m) => (
              <ChatBubble key={m.id} message={m} />
            ))}
            {asking && streamingAnswer && (
              <ChatBubble
                message={{ id: "streaming", role: "assistant", content: streamingAnswer, createdAt: "" }}
              />
            )}
            {asking && !streamingAnswer && (
              <div className="text-sm text-zinc-400">Thinking…</div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={askQuestion} className="border-t border-zinc-200 p-4 dark:border-zinc-800">
            <div className="flex gap-2">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={
                  notebook.sources.length === 0
                    ? "Upload a source first…"
                    : "Ask a question about your sources…"
                }
                className="flex-1 rounded-lg border border-zinc-300 px-4 py-2 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className="rounded-lg bg-black px-4 py-2 font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black"
              >
                Ask
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-2xl whitespace-pre-wrap rounded-lg px-4 py-2 text-sm ${
          isUser
            ? "bg-black text-white dark:bg-white dark:text-black"
            : "bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100"
        }`}
      >
        {message.content}
      </div>
    </div>
  );
}

import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import type { ChatMessage, Notebook, Source } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "db.json");

interface Db {
  notebooks: Notebook[];
}

function readDb(): Db {
  if (!fs.existsSync(DB_PATH)) {
    return { notebooks: [] };
  }
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return raw.trim() ? JSON.parse(raw) : { notebooks: [] };
}

function writeDb(db: Db) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

export function listNotebooks(): Notebook[] {
  return readDb().notebooks;
}

export function getNotebook(id: string): Notebook | undefined {
  return readDb().notebooks.find((n) => n.id === id);
}

export function createNotebook(title: string): Notebook {
  const db = readDb();
  const notebook: Notebook = {
    id: randomUUID(),
    title,
    summary: null,
    sources: [],
    messages: [],
    createdAt: new Date().toISOString(),
  };
  db.notebooks.unshift(notebook);
  writeDb(db);
  return notebook;
}

export function deleteNotebook(id: string) {
  const db = readDb();
  db.notebooks = db.notebooks.filter((n) => n.id !== id);
  writeDb(db);
}

export function addSource(notebookId: string, title: string, content: string): Source {
  const db = readDb();
  const notebook = db.notebooks.find((n) => n.id === notebookId);
  if (!notebook) throw new Error("Notebook not found");
  const source: Source = {
    id: randomUUID(),
    title,
    content,
    createdAt: new Date().toISOString(),
  };
  notebook.sources.push(source);
  writeDb(db);
  return source;
}

export function deleteSource(notebookId: string, sourceId: string) {
  const db = readDb();
  const notebook = db.notebooks.find((n) => n.id === notebookId);
  if (!notebook) throw new Error("Notebook not found");
  notebook.sources = notebook.sources.filter((s) => s.id !== sourceId);
  writeDb(db);
}

export function addMessage(notebookId: string, message: ChatMessage) {
  const db = readDb();
  const notebook = db.notebooks.find((n) => n.id === notebookId);
  if (!notebook) throw new Error("Notebook not found");
  notebook.messages.push(message);
  writeDb(db);
}

export function setSummary(notebookId: string, summary: string) {
  const db = readDb();
  const notebook = db.notebooks.find((n) => n.id === notebookId);
  if (!notebook) throw new Error("Notebook not found");
  notebook.summary = summary;
  writeDb(db);
}

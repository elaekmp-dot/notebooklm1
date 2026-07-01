export interface Source {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface Notebook {
  id: string;
  title: string;
  summary: string | null;
  sources: Source[];
  messages: ChatMessage[];
  createdAt: string;
}

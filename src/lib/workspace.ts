/**
 * Pure workspace logic (no browser APIs) so it can be unit-tested in Node.
 *
 * Covers: conversations, messages, notes, memory, projects, prompts, tools,
 *         AI provider configs.
 */
import type {
  AIProviderConfig,
  Conversation,
  ChatMessage,
  MemoryRecord,
  Note,
  Project,
  Prompt,
  Role,
  Tool,
} from "./types";

export const MAX_HISTORY = 50;

/* ------------------------------------------------------------------ */
/* Ids                                                                */
/* ------------------------------------------------------------------ */

let counter = 0;
export function newId(prefix = "id"): string {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

export function createMessage(
  role: Role,
  content: string,
  now = Date.now(),
  model?: string
): ChatMessage {
  return { id: newId("msg"), role, content, createdAt: now, model };
}

export function trimHistory(messages: ChatMessage[], limit = MAX_HISTORY): ChatMessage[] {
  return messages.length > limit ? messages.slice(messages.length - limit) : messages;
}

/* ------------------------------------------------------------------ */
/* Conversations                                                      */
/* ------------------------------------------------------------------ */

export function createConversation(
  providerId: string,
  model: string,
  now = Date.now(),
  title = "New chat"
): Conversation {
  return {
    id: newId("conv"),
    title,
    providerId,
    model,
    messages: [],
    createdAt: now,
    updatedAt: now,
    pinned: false,
    archived: false,
    favorite: false,
  };
}

export function updateConversation(
  conversations: Conversation[],
  id: string,
  patch: Partial<Omit<Conversation, "id" | "createdAt">>,
  now = Date.now()
): Conversation[] {
  return conversations.map((c) =>
    c.id === id ? { ...c, ...patch, updatedAt: now } : c
  );
}

export function deleteConversation(conversations: Conversation[], id: string): Conversation[] {
  return conversations.filter((c) => c.id !== id);
}

export function conversationTitle(conv: Conversation): string {
  const t = conv.title.trim();
  if (t && t !== "New chat") return t;
  const first = conv.messages.find((m) => m.role === "user")?.content.trim();
  if (first) return first.slice(0, 48) + (first.length > 48 ? "…" : "");
  return "New chat";
}

export function searchConversations(
  conversations: Conversation[],
  query: string
): Conversation[] {
  const q = query.trim().toLowerCase();
  const sorted = [...conversations].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!q) return sorted;
  return sorted.filter((c) =>
    c.title.toLowerCase().includes(q) ||
    c.messages.some((m) => m.content.toLowerCase().includes(q))
  );
}

/* ------------------------------------------------------------------ */
/* Notes                                                              */
/* ------------------------------------------------------------------ */

export function createNote(
  title = "",
  body = "",
  now = Date.now()
): Note {
  return {
    id: newId("note"),
    title,
    body,
    category: "",
    tags: [],
    pinned: false,
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateNote(
  notes: Note[],
  id: string,
  patch: Partial<Pick<Note, "title" | "body" | "category" | "tags" | "pinned" | "favorite" | "projectId">>,
  now = Date.now()
): Note[] {
  return notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n));
}

export function deleteNote(notes: Note[], id: string): Note[] {
  return notes.filter((n) => n.id !== id);
}

export function noteTitle(note: Note): string {
  const t = note.title.trim();
  if (t) return t;
  const firstLine = note.body.trim().split("\n")[0]?.trim();
  return firstLine ? firstLine.slice(0, 60) : "Untitled note";
}

export function searchNotes(notes: Note[], query: string): Note[] {
  const q = query.trim().toLowerCase();
  const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!q) return sorted;
  return sorted.filter(
    (n) =>
      n.title.toLowerCase().includes(q) ||
      n.body.toLowerCase().includes(q) ||
      n.tags.some((t) => t.toLowerCase().includes(q))
  );
}

/* ------------------------------------------------------------------ */
/* Memory                                                             */
/* ------------------------------------------------------------------ */

export function createMemory(
  content: string,
  category = "general",
  tags: string[] = [],
  now = Date.now()
): MemoryRecord {
  return {
    id: newId("mem"),
    content,
    category,
    tags,
    pinned: false,
    enabled: true,
    createdAt: now,
    updatedAt: now,
    lastUsedAt: null,
    usageCount: 0,
  };
}

export function updateMemory(
  records: MemoryRecord[],
  id: string,
  patch: Partial<Pick<MemoryRecord, "content" | "category" | "tags" | "pinned" | "enabled">>,
  now = Date.now()
): MemoryRecord[] {
  return records.map((m) => (m.id === id ? { ...m, ...patch, updatedAt: now } : m));
}

export function deleteMemory(records: MemoryRecord[], id: string): MemoryRecord[] {
  return records.filter((m) => m.id !== id);
}

export function searchMemory(records: MemoryRecord[], query: string): MemoryRecord[] {
  const q = query.trim().toLowerCase();
  const sorted = [...records].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!q) return sorted;
  return sorted.filter(
    (m) =>
      m.content.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.tags.some((t) => t.toLowerCase().includes(q))
  );
}

/** Select memory records relevant to a query (simple keyword overlap). */
export function relevantMemory(
  records: MemoryRecord[],
  query: string,
  limit = 8
): MemoryRecord[] {
  const q = query.toLowerCase();
  const enabled = records.filter((m) => m.enabled);
  if (!q) return enabled.filter((m) => m.pinned).slice(0, limit);
  const scored = enabled.map((m) => {
    const text = (m.content + " " + m.tags.join(" ") + " " + m.category).toLowerCase();
    const words = q.split(/\s+/).filter((w) => w.length > 2);
    let score = 0;
    for (const w of words) {
      if (text.includes(w)) score += 1;
    }
    if (m.pinned) score += 2;
    return { m, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.m);
}

/* ------------------------------------------------------------------ */
/* Projects                                                           */
/* ------------------------------------------------------------------ */

export function createProject(
  name: string,
  description = "",
  now = Date.now()
): Project {
  return {
    id: newId("proj"),
    name: name || "Untitled project",
    description,
    icon: "folder",
    color: "#8b5cf6",
    instructions: "",
    archived: false,
    favorite: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateProject(
  projects: Project[],
  id: string,
  patch: Partial<Omit<Project, "id" | "createdAt">>,
  now = Date.now()
): Project[] {
  return projects.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: now } : p));
}

export function deleteProject(projects: Project[], id: string): Project[] {
  return projects.filter((p) => p.id !== id);
}

export function searchProjects(projects: Project[], query: string): Project[] {
  const q = query.trim().toLowerCase();
  const sorted = [...projects].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!q) return sorted;
  return sorted.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.instructions.toLowerCase().includes(q)
  );
}

/* ------------------------------------------------------------------ */
/* Prompts                                                            */
/* ------------------------------------------------------------------ */

export function createPrompt(
  title: string,
  content = "",
  now = Date.now()
): Prompt {
  return {
    id: newId("prompt"),
    title: title || "Untitled prompt",
    content,
    category: "",
    tags: [],
    variables: extractVariables(content),
    favorite: false,
    modelSpecific: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function updatePrompt(
  prompts: Prompt[],
  id: string,
  patch: Partial<Omit<Prompt, "id" | "createdAt">>,
  now = Date.now()
): Prompt[] {
  return prompts.map((p) => {
    if (p.id !== id) return p;
    const next = { ...p, ...patch, updatedAt: now };
    if (patch.content !== undefined) next.variables = extractVariables(next.content);
    return next;
  });
}

export function deletePrompt(prompts: Prompt[], id: string): Prompt[] {
  return prompts.filter((p) => p.id !== id);
}

export function searchPrompts(prompts: Prompt[], query: string): Prompt[] {
  const q = query.trim().toLowerCase();
  const sorted = [...prompts].sort((a, b) => b.updatedAt - a.updatedAt);
  if (!q) return sorted;
  return sorted.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
  );
}

export function extractVariables(content: string): string[] {
  const matches = content.match(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g) || [];
  const unique = [...new Set(matches.map((m) => m.slice(1, -1)))];
  return unique;
}

export function applyPromptVariables(
  content: string,
  values: Record<string, string>
): string {
  let out = content;
  for (const [k, v] of Object.entries(values)) {
    out = out.split(`{${k}}`).join(v);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Tools                                                              */
/* ------------------------------------------------------------------ */

export function createTool(
  name: string,
  description: string,
  category: string,
  icon: string,
  schema: Record<string, unknown> = {},
  now = Date.now()
): Tool {
  return {
    id: newId("tool"),
    name,
    description,
    category,
    icon,
    favorite: false,
    schema,
    lastUsedAt: null,
    data: {},
  };
}

export function updateTool(
  tools: Tool[],
  id: string,
  patch: Partial<Omit<Tool, "id">>,
  now = Date.now()
): Tool[] {
  return tools.map((t) => (t.id === id ? { ...t, ...patch, lastUsedAt: now } : t));
}

export function deleteTool(tools: Tool[], id: string): Tool[] {
  return tools.filter((t) => t.id !== id);
}

export function searchTools(tools: Tool[], query: string): Tool[] {
  const q = query.trim().toLowerCase();
  const sorted = [...tools].sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
  if (!q) return sorted;
  return sorted.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
  );
}

/* ------------------------------------------------------------------ */
/* AI providers                                                       */
/* ------------------------------------------------------------------ */

export function createProvider(
  name: string,
  type: "demo" | "custom" = "custom",
  now = Date.now()
): AIProviderConfig {
  return {
    id: newId("prov"),
    name: name || "New provider",
    type,
    endpoint: type === "custom" ? "https://api.openai.com/v1/chat/completions" : undefined,
    model: type === "demo" ? "demo-local" : "gpt-4o-mini",
    models: [],
    timeout: 30000,
    enabled: true,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateProvider(
  providers: AIProviderConfig[],
  id: string,
  patch: Partial<Omit<AIProviderConfig, "id" | "createdAt">>,
  now = Date.now()
): AIProviderConfig[] {
  return providers.map((p) =>
    p.id === id ? { ...p, ...patch, updatedAt: now } : p
  );
}

export function deleteProvider(providers: AIProviderConfig[], id: string): AIProviderConfig[] {
  return providers.filter((p) => p.id !== id);
}

/* ------------------------------------------------------------------ */
/* Misc helpers                                                       */
/* ------------------------------------------------------------------ */

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

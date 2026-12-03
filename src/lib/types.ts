/** Shared data types for the NeuroDesk workspace. */

export type Role = "system" | "user" | "assistant";
export type Theme = "deep-space" | "midnight" | "graphite";
export type PerfMode = "ultimate" | "balanced" | "performance";
export type ProviderId = string;

/** A chat message. */
export interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: number;
  /** Optional model that produced the message. */
  model?: string;
  /** Whether the message is still being streamed. */
  streaming?: boolean;
  /** Attachments referenced by this message. */
  attachments?: MessageAttachment[];
}

/** A file attachment attached to a message or note. */
export interface MessageAttachment {
  id: string;
  name: string;
  type: string;          /* mime type */
  size: number;
  dataUrl?: string;      /* for preview (images/text) */
  preview?: string;      /* thumbnail/data url */
  uploadedAt: number;
}

/** A single conversation / chat. */
export interface Conversation {
  id: string;
  title: string;
  projectId?: string;
  providerId: string;
  model: string;
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  archived: boolean;
  favorite: boolean;
}

/** AI provider configuration. */
export interface AIProviderConfig {
  id: ProviderId;
  name: string;
  type: "demo" | "custom";            /* extensible adapter architecture */
  endpoint?: string;
  model: string;
  models: string[];                   /* known / discovered models */
  apiKey?: string;
  timeout: number;                    /* ms */
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Persisted settings. Secrets (api keys) are separated from ordinary settings. */
export interface Settings {
  /* Appearance */
  theme: Theme;
  accentColor: string;
  glassIntensity: number;    /* 0-100 */
  blurIntensity: number;     /* 0-100 */
  glowIntensity: number;     /* 0-100 */
  gradientIntensity: number; /* 0-100 */
  animationSpeed: number;    /* 0-100 */
  animationIntensity: number; /* 0-100 */
  radius: number;            /* px */
  fontSize: number;          /* rem */
  density: "compact" | "comfortable" | "spacious";
  reducedMotion: boolean;
  perfMode: PerfMode;

  /* AI */
  defaultProviderId: ProviderId | null;
  defaultModel: string;
  systemInstructions: string;
  streaming: boolean;
  contextLimit: number;      /* max messages sent to model */
  errorHandling: "report" | "silent";

  /* Privacy */
  encryptSecrets: boolean;
  warnAboutClientStorage: boolean;
  includeKeysInExport: boolean;

  /* Data */
  lastBackupAt: number | null;
}

export const PROVIDER_TEMPLATES: Omit<AIProviderConfig, "id" | "createdAt" | "updatedAt">[] = [
  {
    name: "OpenAI",
    type: "custom",
    endpoint: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o-mini",
    models: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"],
    timeout: 30000,
    enabled: true,
  },
  {
    name: "Google Gemini",
    type: "custom",
    endpoint: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    model: "gemini-1.5-flash",
    models: ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-2.0-flash-exp"],
    timeout: 30000,
    enabled: true,
  },
  {
    name: "Groq",
    type: "custom",
    endpoint: "https://api.groq.com/openai/v1/chat/completions",
    model: "llama-3.1-70b-versatile",
    models: ["llama-3.1-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
    timeout: 30000,
    enabled: true,
  },
  {
    name: "OpenRouter",
    type: "custom",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    model: "openai/gpt-4o-mini",
    models: ["openai/gpt-4o-mini", "anthropic/claude-3.5-sonnet", "google/gemini-flash-1.5"],
    timeout: 30000,
    enabled: true,
  },
  {
    name: "Ollama (local)",
    type: "custom",
    endpoint: "http://localhost:11434/v1/chat/completions",
    model: "llama3.2",
    models: ["llama3.2", "mistral", "codellama", "phi3"],
    timeout: 60000,
    enabled: true,
  },
];

export const DEFAULT_PROVIDER: AIProviderConfig = {
  id: "demo",
  name: "Demo (on-device)",
  type: "demo",
  model: "demo-local",
  models: ["demo-local"],
  apiKey: undefined,
  timeout: 30000,
  enabled: true,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "deep-space",
  accentColor: "#9b83f7",
  glassIntensity: 70,
  blurIntensity: 70,
  glowIntensity: 60,
  gradientIntensity: 60,
  animationSpeed: 70,
  animationIntensity: 70,
  radius: 20,
  fontSize: 1,
  density: "comfortable",
  reducedMotion: false,
  perfMode: "ultimate",
  defaultProviderId: null,
  defaultModel: "demo-local",
  systemInstructions: "",
  streaming: true,
  contextLimit: 50,
  errorHandling: "report",
  encryptSecrets: false,
  warnAboutClientStorage: true,
  includeKeysInExport: false,
  lastBackupAt: null,
};

/** Memory record (long-term memory). */
export interface MemoryRecord {
  id: string;
  content: string;
  category: string;
  tags: string[];
  pinned: boolean;
  enabled: boolean;
  createdAt: number;
  updatedAt: number;
  /** Last time this record was included in a model context. */
  lastUsedAt: number | null;
  usageCount: number;
}

/** Project workspace. */
export interface Project {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  instructions: string;
  archived: boolean;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Prompt template. */
export interface Prompt {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  variables: string[];          /* variable names like {name} */
  favorite: boolean;
  modelSpecific: string | null; /* model id this prompt is tuned for, or null */
  createdAt: number;
  updatedAt: number;
}

/** Note (kept for backward compatibility + extensions). */
export interface Note {
  id: string;
  title: string;
  body: string;
  projectId?: string;
  category: string;
  tags: string[];
  pinned: boolean;
  favorite: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Tool definition. */
export interface Tool {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  favorite: boolean;
  /** Input schema (JSON Schema-ish) for the tool's form. */
  schema: Record<string, unknown>;
  /** Last used timestamp. */
  lastUsedAt: number | null;
  /** Persisted per-tool user data. */
  data: Record<string, unknown>;
}

/** Top-level app state persisted to localStorage. */
export interface WorkspaceState {
  version: number;
  conversations: Conversation[];
  activeConversationId: string | null;
  providers: AIProviderConfig[];
  memory: MemoryRecord[];
  projects: Project[];
  prompts: Prompt[];
  notes: Note[];
  tools: Tool[];
  settings: Settings;
}

export const STATE_VERSION = 2;

export const EMPTY_STATE: WorkspaceState = {
  version: STATE_VERSION,
  conversations: [],
  activeConversationId: null,
  providers: [DEFAULT_PROVIDER],
  memory: [],
  projects: [],
  prompts: [],
  notes: [],
  tools: [],
  settings: DEFAULT_SETTINGS,
};

export interface BackupData {
  version: number;
  exportedAt: number;
  appVersion: string;
  state: WorkspaceState;
  /** Whether secrets were included. */
  includeSecrets: boolean;
}

/** Search result for memory / notes / conversations. */
export interface SearchResult<T> {
  item: T;
  score: number;
  matches: string[];
}

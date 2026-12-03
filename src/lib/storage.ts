/**
 * localStorage persistence for NeuroDesk.
 *
 * - Versioned state (STATE_VERSION) with migration on load.
 * - Every access is guarded: storage can be blocked, full, or private-mode.
 * - Optional Web Crypto API encryption for secrets (API keys).
 * - Export / import for backup & restore.
 */

import {
  DEFAULT_PROVIDER,
  DEFAULT_SETTINGS,
  EMPTY_STATE,
  STATE_VERSION,
  type AIProviderConfig,
  type BackupData,
  type Settings,
  type WorkspaceState,
} from "./types";

const KEY = "neurodesk:v2";
const SECRET_KEY = "neurodesk:secrets:v1";
const APP_VERSION = "2.0.0";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

/** Now as ms. */
const now = () => Date.now();

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/* ------------------------------------------------------------------ */
/* Optional secret encryption (Web Crypto API)                        */
/* ------------------------------------------------------------------ */

/** Passphrase-based encryption helpers. These are utilities only: the current
    provider-key store is not encrypted unless a future UI flow explicitly uses them. */
async function deriveKey(passphrase: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const salt = new Uint8Array([0x1a, 0x2b, 0x3c, 0x4d, 0x5e, 0x6f]);
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function encryptSecret(
  passphrase: string,
  plaintext: string
): Promise<string> {
  const key = await deriveKey(passphrase);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const ct = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    enc.encode(plaintext)
  );
  const combined = new Uint8Array(iv.length + ct.byteLength);
  combined.set(iv);
  combined.set(new Uint8Array(ct), iv.length);
  return btoa(String.fromCharCode(...combined));
}

export async function decryptSecret(
  passphrase: string,
  ciphertextB64: string
): Promise<string> {
  const key = await deriveKey(passphrase);
  const data = Uint8Array.from(atob(ciphertextB64), (c) => c.charCodeAt(0));
  const iv = data.slice(0, 12);
  const ct = data.slice(12);
  const dec = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ct
  );
  return new TextDecoder().decode(dec);
}

/* ------------------------------------------------------------------ */
/* Storage primitives                                                 */
/* ------------------------------------------------------------------ */

let _storageAvailable = typeof window !== "undefined";
if (_storageAvailable) {
  try {
    window.localStorage.setItem("__nd_probe__", "1");
    window.localStorage.removeItem("__nd_probe__");
  } catch {
    _storageAvailable = false;
  }
}

export function isStorageAvailable(): boolean {
  return _storageAvailable;
}

/** Load raw state from localStorage. */
export function loadStateRaw(): string | null {
  if (!_storageAvailable) return null;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

/** Save raw state to localStorage. */
export function saveStateRaw(text: string): boolean {
  if (!_storageAvailable) return false;
  try {
    window.localStorage.setItem(KEY, text);
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* State load / save                                                  */
/* ------------------------------------------------------------------ */

/** Load and migrate workspace state. Returns EMPTY_STATE on any failure. */
export function loadState(): WorkspaceState {
  if (!_storageAvailable) return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    return migrate(parsed);
  } catch {
    return EMPTY_STATE;
  }
}

/** Persist state (guarded). Never throws. */
export function saveState(state: WorkspaceState): boolean {
  if (!_storageAvailable) return false;
  try {
    // Keep provider credentials out of the primary workspace document.
    const safeState: WorkspaceState = {
      ...state,
      providers: state.providers.map(({ apiKey: _apiKey, ...provider }) => provider),
    };
    window.localStorage.setItem(KEY, JSON.stringify(safeState));
    return true;
  } catch {
    return false;
  }
}

/** Migration from older versions to STATE_VERSION. */
function migrate(parsed: Partial<WorkspaceState>): WorkspaceState {
  const state = deepClone<WorkspaceState>(EMPTY_STATE);
  const version = (parsed.version as number) || 1;

  /* conversations */
  if (Array.isArray(parsed.conversations)) {
    state.conversations = parsed.conversations.map((c) => ({
      ...c,
      messages: Array.isArray(c.messages) ? c.messages : [],
      pinned: !!c.pinned,
      archived: !!c.archived,
      favorite: !!c.favorite,
      createdAt: c.createdAt || Date.now(),
      updatedAt: c.updatedAt || Date.now(),
    }));
  }

  /* providers: migrate any legacy inline keys into the separate secret store. */
  if (Array.isArray(parsed.providers) && parsed.providers.length > 0) {
    state.providers = parsed.providers.map((p) => {
      const legacyKey = typeof p.apiKey === "string" ? p.apiKey : "";
      if (legacyKey && p.id) setSecret(p.id, legacyKey);
      const { apiKey: _legacyKey, ...safeProvider } = p;
      return {
        ...DEFAULT_PROVIDER,
        ...safeProvider,
        apiKey: undefined,
        models: Array.isArray(p.models) ? p.models : [p.model],
        enabled: p.enabled !== false,
      };
    });
  } else {
    state.providers = [DEFAULT_PROVIDER];
  }

  /* memory */
  if (Array.isArray(parsed.memory)) {
    state.memory = parsed.memory.map((m) => ({
      ...m,
      tags: Array.isArray(m.tags) ? m.tags : [],
      pinned: !!m.pinned,
      enabled: m.enabled !== false,
      createdAt: m.createdAt || Date.now(),
      updatedAt: m.updatedAt || Date.now(),
      lastUsedAt: m.lastUsedAt ?? null,
      usageCount: m.usageCount || 0,
    }));
  }

  /* projects */
  if (Array.isArray(parsed.projects)) {
    state.projects = parsed.projects.map((p) => ({
      ...p,
      archived: !!p.archived,
      favorite: !!p.favorite,
      createdAt: p.createdAt || Date.now(),
      updatedAt: p.updatedAt || Date.now(),
    }));
  }

  /* prompts */
  if (Array.isArray(parsed.prompts)) {
    state.prompts = parsed.prompts.map((p) => ({
      ...p,
      tags: Array.isArray(p.tags) ? p.tags : [],
      variables: Array.isArray(p.variables) ? p.variables : [],
      favorite: !!p.favorite,
      createdAt: p.createdAt || Date.now(),
      updatedAt: p.updatedAt || Date.now(),
    }));
  }

  /* notes */
  if (Array.isArray(parsed.notes)) {
    state.notes = parsed.notes.map((n) => ({
      ...n,
      category: n.category || "",
      tags: Array.isArray(n.tags) ? n.tags : [],
      pinned: !!n.pinned,
      favorite: !!n.favorite,
      createdAt: n.createdAt || Date.now(),
      updatedAt: n.updatedAt || Date.now(),
    }));
  }

  /* tools */
  if (Array.isArray(parsed.tools)) {
    state.tools = parsed.tools.map((t) => ({
      ...t,
      favorite: !!t.favorite,
      schema: t.schema || {},
      data: t.data || {},
      lastUsedAt: t.lastUsedAt ?? null,
    }));
  }

  /* settings */
  state.settings = {
    ...DEFAULT_SETTINGS,
    ...(parsed.settings || {}),
    perfMode:
      parsed.settings?.perfMode &&
      ["ultimate", "balanced", "performance"].includes(parsed.settings.perfMode)
        ? (parsed.settings.perfMode as Settings["perfMode"])
        : DEFAULT_SETTINGS.perfMode,
    density:
      parsed.settings?.density &&
      ["compact", "comfortable", "spacious"].includes(parsed.settings.density)
        ? (parsed.settings.density as Settings["density"])
        : DEFAULT_SETTINGS.density,
  };

  /* active conversation */
  state.activeConversationId =
    typeof parsed.activeConversationId === "string"
      ? parsed.activeConversationId
      : null;

  return state;
}

/** Secret store: API keys are stored separately from the main state and are
    excluded from exports by default. This localStorage record is not encrypted. */
export interface SecretStore {
  keys: Record<string, string>; /* providerId -> apiKey */
  updatedAt: number;
}

export function loadSecrets(): SecretStore {
  if (!_storageAvailable) return { keys: {}, updatedAt: now() };
  try {
    const raw = window.localStorage.getItem(SECRET_KEY);
    if (!raw) return { keys: {}, updatedAt: now() };
    const parsed = JSON.parse(raw) as Partial<SecretStore>;
    return {
      keys: typeof parsed.keys === "object" && parsed.keys !== null ? parsed.keys : {},
      updatedAt: parsed.updatedAt || now(),
    };
  } catch {
    return { keys: {}, updatedAt: now() };
  }
}

export function saveSecrets(store: SecretStore): boolean {
  if (!_storageAvailable) return false;
  try {
    window.localStorage.setItem(SECRET_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function getSecret(providerId: string): string | undefined {
  return loadSecrets().keys[providerId];
}

export function setSecret(providerId: string, value: string): boolean {
  const store = loadSecrets();
  store.keys[providerId] = value;
  store.updatedAt = now();
  return saveSecrets(store);
}

export function removeSecret(providerId: string): boolean {
  const store = loadSecrets();
  delete store.keys[providerId];
  store.updatedAt = now();
  return saveSecrets(store);
}

/* ------------------------------------------------------------------ */
/* Backup / restore                                                   */
/* ------------------------------------------------------------------ */

/** Build a versioned backup package. By default excludes secrets. */
export function buildBackup(state: WorkspaceState, includeSecrets = false): BackupData {
  const backupState = deepClone(state);
  backupState.providers = backupState.providers.map((provider) => ({
    ...provider,
    apiKey: includeSecrets ? getSecret(provider.id) : undefined,
  }));
  return {
    version: 1,
    exportedAt: now(),
    appVersion: APP_VERSION,
    state: backupState,
    includeSecrets,
  };
}

/** Serialize backup to a JSON string (ready to download). */
export function serializeBackup(backup: BackupData): string {
  return JSON.stringify(backup, null, 2);
}

/** Validate and parse an imported backup. Accepts JSON text or a parsed object. */
export function parseBackup(input: string | unknown): BackupData {
  let parsed: unknown = input;
  if (typeof input === "string") {
    try {
      parsed = JSON.parse(input);
    } catch {
      throw new Error("The selected file is not valid JSON.");
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid backup: expected a NeuroDesk backup object.");
  }

  const candidate = parsed as Partial<BackupData>;
  if (candidate.version !== 1) {
    throw new Error(`Unsupported backup version: ${String(candidate.version)}.`);
  }
  if (!candidate.state || typeof candidate.state !== "object" || Array.isArray(candidate.state)) {
    throw new Error("Invalid backup: missing workspace state.");
  }

  const state = candidate.state as Partial<WorkspaceState>;
  const collectionKeys: (keyof WorkspaceState)[] = [
    "conversations", "providers", "memory", "projects", "prompts", "notes", "tools",
  ];
  for (const key of collectionKeys) {
    const collection = state[key];
    if (!Array.isArray(collection)) {
      throw new Error(`Invalid backup: "${key}" must be an array.`);
    }
    if (collection.some((item) => !item || typeof item !== "object" || typeof (item as { id?: unknown }).id !== "string" || !(item as { id: string }).id.trim())) {
      throw new Error(`Invalid backup: one or more "${key}" entries have no valid id.`);
    }
  }
  if (!state.settings || typeof state.settings !== "object" || Array.isArray(state.settings)) {
    throw new Error("Invalid backup: settings are missing or invalid.");
  }
  if (typeof candidate.exportedAt !== "number" || !Number.isFinite(candidate.exportedAt)) {
    throw new Error("Invalid backup: export timestamp is missing or invalid.");
  }

  return {
    version: 1,
    exportedAt: candidate.exportedAt,
    appVersion: typeof candidate.appVersion === "string" ? candidate.appVersion : "unknown",
    state: candidate.state as WorkspaceState,
    includeSecrets: candidate.includeSecrets === true,
  };
}

/** Apply an imported backup onto current state (does not persist). Returns
   the merged state. The caller decides whether to overwrite. */
export function mergeBackup(
  current: WorkspaceState,
  backup: BackupData,
  overwrite = false
): WorkspaceState {
  if (overwrite) {
    const state = deepClone(backup.state);
    state.settings = {
      ...current.settings,
      ...state.settings,
    };
    return state;
  }
  /* Non-destructive merge: add items that don't exist (by id). */
  const state = deepClone(current);
  const addUnique = <T extends { id: string }>(dest: T[], src: T[]) => {
    const existingIds = new Set(dest.map((i) => i.id));
    for (const item of src) {
      if (!existingIds.has(item.id)) {
        dest.push(item);
        existingIds.add(item.id);
      }
    }
    return dest;
  };
  state.conversations = addUnique(state.conversations, backup.state.conversations);
  state.providers = addUnique(state.providers, backup.state.providers);
  state.memory = addUnique(state.memory, backup.state.memory);
  state.projects = addUnique(state.projects, backup.state.projects);
  state.prompts = addUnique(state.prompts, backup.state.prompts);
  state.notes = addUnique(state.notes, backup.state.notes);
  state.tools = addUnique(state.tools, backup.state.tools);
  return state;
}

/** Storage usage estimate (best effort). */
export function storageInfo(): {
  used: number;
  quota: number;
  available: boolean;
} {
  if (!_storageAvailable) return { used: 0, quota: 0, available: false };
  let used = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k) {
        const v = window.localStorage.getItem(k) ?? "";
        used += k.length + v.length;
      }
    }
  } catch {
    /* ignore */
  }
  let quota = 0;
  try {
    if (navigator.storage && typeof navigator.storage.estimate === "function") {
      /* estimate() is async; leave quota 0 for sync return. */
    }
  } catch {
    /* ignore */
  }
  return { used, quota, available: true };
}

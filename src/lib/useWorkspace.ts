"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getProvider } from "./ai";
import { loadState, saveState, loadSecrets, setSecret, removeSecret, buildBackup, mergeBackup, parseBackup } from "./storage";
import {
  EMPTY_STATE,
  type Conversation,
  type ChatMessage,
  type MemoryRecord,
  type Note,
  type Project,
  type Prompt,
  type Settings,
  type Tool,
  type WorkspaceState,
  type AIProviderConfig,
} from "./types";
import {
  createConversation,
  updateConversation,
  deleteConversation,
  createMessage,
  trimHistory,
  relevantMemory,
  createNote,
  updateNote,
  deleteNote,
  createMemory,
  updateMemory,
  deleteMemory,
  createProject,
  updateProject,
  deleteProject,
  createPrompt,
  updatePrompt,
  deletePrompt,
  createProvider,
  updateProvider,
  deleteProvider,
  createTool,
  updateTool,
  deleteTool,
} from "./workspace";

/** Single hook owning all workspace state, persistence, and chat round-trips. */
export function useWorkspace() {
  const [state, setState] = useState<WorkspaceState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [secrets, setSecrets] = useState<Record<string, string>>({});
  const [thinking, setThinking] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const streamingTextRef = useRef("");
  const stateRef = useRef(state);
  stateRef.current = state;

  /* Load once on client. */
  useEffect(() => {
    setState(loadState());
    setSecrets(loadSecrets().keys);
    setReady(true);
  }, []);

  /* Persist after load. */
  useEffect(() => {
    if (ready) saveState(state);
  }, [state, ready]);

  /* Apply performance mode + reduced motion to <html>. */
  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.setAttribute("data-perf-mode", state.settings.perfMode);
    root.setAttribute("data-reduced-motion", String(state.settings.reducedMotion));
    root.style.setProperty("--nd-accent", state.settings.accentColor);
  }, [state.settings.perfMode, state.settings.reducedMotion, state.settings.accentColor, ready]);

  /* ------------------------------------------------------------------ */
  /* Chat send / stop                                                   */
  /* ------------------------------------------------------------------ */
  const send = useCallback(async (convId: string, text: string) => {
    const content = text.trim();
    if (!content || abortRef.current) return;
    setError(null);
    streamingTextRef.current = "";
    setStreamingText("");

    const currentState = stateRef.current;
    const conv = currentState.conversations.find((conversation) => conversation.id === convId);
    if (!conv) return;

    const providerConfig = currentState.providers.find((provider) => provider.id === conv.providerId) || null;
    if (providerConfig && !providerConfig.enabled) {
      setError("This provider is disabled. Enable it in AI Providers or choose another model.");
      return;
    }
    const providerKey = providerConfig ? loadSecrets().keys[providerConfig.id] : undefined;
    const provider = getProvider(providerConfig ? { ...providerConfig, apiKey: providerKey } : null, currentState.settings.streaming);

    const userMessage = createMessage("user", content, Date.now(), conv.model);
    const history = trimHistory([...conv.messages, userMessage], currentState.settings.contextLimit);
    const selectedProject = conv.projectId ? currentState.projects.find((project) => project.id === conv.projectId) : undefined;
    const memories = relevantMemory(currentState.memory, content, 6);
    const systemParts = [
      currentState.settings.systemInstructions.trim(),
      conv.systemInstruction?.trim() ? `Conversation instructions:\n${conv.systemInstruction.trim()}` : "",
      selectedProject?.instructions?.trim() ? `Project instructions:\n${selectedProject.instructions.trim()}` : "",
      memories.length ? `Relevant saved memory (use only when helpful):\n${memories.map((memory) => `- ${memory.content}`).join("\n")}` : "",
    ].filter(Boolean);
    const requestHistory = systemParts.length
      ? [createMessage("system", systemParts.join("\n\n"), Date.now(), conv.model), ...history]
      : history;

    const normalizedTitle = content.replace(/\s+/g, " ");
    const autoTitle = conv.title === "New chat" || conv.title === "New conversation"
      ? `${normalizedTitle.slice(0, 48)}${normalizedTitle.length > 48 ? "…" : ""}`
      : conv.title;
    const usedIds = new Set(memories.map((memory) => memory.id));
    const nextState: WorkspaceState = {
      ...currentState,
      memory: currentState.memory.map((memory) => usedIds.has(memory.id)
        ? { ...memory, lastUsedAt: Date.now(), usageCount: memory.usageCount + 1 }
        : memory),
      conversations: currentState.conversations.map((conversation) => conversation.id === convId
        ? { ...conversation, title: autoTitle, messages: history, updatedAt: Date.now() }
        : conversation),
    };
    stateRef.current = nextState;
    setState(nextState);
    setThinking(true);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      if (currentState.settings.streaming) {
        const reply = await provider.stream(requestHistory, controller.signal, (chunk) => {
          streamingTextRef.current += chunk;
          setStreamingText(streamingTextRef.current);
        });
        setState((previous) => ({
          ...previous,
          conversations: previous.conversations.map((conversation) => conversation.id === convId
            ? {
                ...conversation,
                messages: trimHistory([...conversation.messages, createMessage("assistant", reply, Date.now(), conv.model)], stateRef.current.settings.contextLimit),
                updatedAt: Date.now(),
              }
            : conversation),
        }));
      } else {
        const reply = await provider.reply(requestHistory, controller.signal);
        setState((previous) => ({
          ...previous,
          conversations: previous.conversations.map((conversation) => conversation.id === convId
            ? {
                ...conversation,
                messages: trimHistory([...conversation.messages, createMessage("assistant", reply, Date.now(), conv.model)], stateRef.current.settings.contextLimit),
                updatedAt: Date.now(),
              }
            : conversation),
        }));
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        const partial = streamingTextRef.current.trim();
        if (partial) {
          setState((previous) => ({
            ...previous,
            conversations: previous.conversations.map((conversation) => conversation.id === convId
              ? {
                  ...conversation,
                  messages: trimHistory([...conversation.messages, createMessage("assistant", partial, Date.now(), conv.model)], stateRef.current.settings.contextLimit),
                  updatedAt: Date.now(),
                }
              : conversation),
          }));
        }
      } else {
        setError((err as Error).message || "Something went wrong.");
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      streamingTextRef.current = "";
      setThinking(false);
      setStreamingText("");
    }
  }, []);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  /* ------------------------------------------------------------------ */
  /* Conversations                                                      */
  /* ------------------------------------------------------------------ */
  const newConversation = useCallback((providerId?: string, model?: string): Conversation => {
    const cfg = stateRef.current.providers.find((p) => p.id === (providerId || stateRef.current.settings.defaultProviderId));
    const conv = createConversation(
      providerId || cfg?.id || "demo",
      model || cfg?.model || "demo-local"
    );
    // Update the ref immediately as well as React state. ChatView can create a
    // conversation and send its first message in the same event; send() reads
    // stateRef before React has had a chance to render the queued state update.
    const nextState = {
      ...stateRef.current,
      conversations: [conv, ...stateRef.current.conversations],
      activeConversationId: conv.id,
    };
    stateRef.current = nextState;
    setState(nextState);
    return conv;
  }, []);

  const setActiveConversation = useCallback((id: string | null) => {
    setState((s) => ({ ...s, activeConversationId: id }));
  }, []);

  const renameConversation = useCallback((id: string, title: string) => {
    setState((s) => ({ ...s, conversations: updateConversation(s.conversations, id, { title }) }));
  }, []);

  const deleteConversationAction = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      conversations: deleteConversation(s.conversations, id),
      activeConversationId: s.activeConversationId === id ? null : s.activeConversationId,
    }));
  }, []);

  const pinConversation = useCallback((id: string, pinned: boolean) => {
    setState((s) => ({ ...s, conversations: updateConversation(s.conversations, id, { pinned }) }));
  }, []);

  const archiveConversation = useCallback((id: string, archived: boolean) => {
    setState((s) => ({ ...s, conversations: updateConversation(s.conversations, id, { archived }) }));
  }, []);

  const favoriteConversation = useCallback((id: string, favorite: boolean) => {
    setState((s) => ({ ...s, conversations: updateConversation(s.conversations, id, { favorite }) }));
  }, []);

  const moveConversationToProject = useCallback((id: string, projectId?: string) => {
    setState((s) => ({ ...s, conversations: updateConversation(s.conversations, id, { projectId }) }));
  }, []);

  const clearConversation = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      conversations: updateConversation(s.conversations, id, { messages: [] }),
    }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Providers                                                          */
  /* ------------------------------------------------------------------ */
  const addProvider = useCallback((cfg: AIProviderConfig) => {
    const { apiKey, ...safeConfig } = cfg;
    setState((s) => ({ ...s, providers: [...s.providers, safeConfig] }));
    if (apiKey?.trim()) {
      setSecret(cfg.id, apiKey.trim());
      setSecrets((s) => ({ ...s, [cfg.id]: apiKey.trim() }));
    }
  }, []);

  const saveProvider = useCallback((cfg: AIProviderConfig) => {
    const { apiKey, ...safeConfig } = cfg;
    setState((s) => ({ ...s, providers: updateProvider(s.providers, cfg.id, safeConfig) }));
    if (apiKey?.trim()) {
      setSecret(cfg.id, apiKey.trim());
      setSecrets((s) => ({ ...s, [cfg.id]: apiKey.trim() }));
    } else {
      removeSecret(cfg.id);
      setSecrets((s) => {
        const next = { ...s };
        delete next[cfg.id];
        return next;
      });
    }
  }, []);

  const removeProvider = useCallback((id: string) => {
    setState((s) => ({ ...s, providers: deleteProvider(s.providers, id) }));
    removeSecret(id);
    setSecrets((s) => {
      const next = { ...s };
      delete next[id];
      return next;
    });
  }, []);

  const testProvider = useCallback(async (cfg: AIProviderConfig): Promise<{ ok: boolean; message: string }> => {
    const provider = getProvider(cfg, false);
    try {
      const reply = await provider.reply([{ id: "t", role: "user", content: "ping", createdAt: Date.now() }], undefined);
      return { ok: true, message: reply.slice(0, 120) };
    } catch (err) {
      return { ok: false, message: (err as Error).message };
    }
  }, []);

  /* ------------------------------------------------------------------ */
  /* Memory                                                             */
  /* ------------------------------------------------------------------ */
  const addMemory = useCallback((content: string, category?: string, tags?: string[]) => {
    const m = createMemory(content, category, tags);
    setState((s) => ({ ...s, memory: [m, ...s.memory] }));
    return m;
  }, []);
  const editMemory = useCallback((id: string, patch: Partial<Pick<MemoryRecord, "content" | "category" | "tags" | "pinned" | "enabled">>) => {
    setState((s) => ({ ...s, memory: updateMemory(s.memory, id, patch) }));
  }, []);
  const removeMemory = useCallback((id: string) => {
    setState((s) => ({ ...s, memory: deleteMemory(s.memory, id) }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Projects                                                           */
  /* ------------------------------------------------------------------ */
  const addProject = useCallback((name: string, description?: string) => {
    const p = createProject(name, description);
    setState((s) => ({ ...s, projects: [p, ...s.projects] }));
    return p;
  }, []);
  const editProject = useCallback((id: string, patch: Partial<Omit<Project, "id" | "createdAt">>) => {
    setState((s) => ({ ...s, projects: updateProject(s.projects, id, patch) }));
  }, []);
  const removeProject = useCallback((id: string) => {
    setState((s) => ({ ...s, projects: deleteProject(s.projects, id) }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Prompts                                                            */
  /* ------------------------------------------------------------------ */
  const addPrompt = useCallback((title: string, content?: string) => {
    const p = createPrompt(title, content);
    setState((s) => ({ ...s, prompts: [p, ...s.prompts] }));
    return p;
  }, []);
  const editPrompt = useCallback((id: string, patch: Partial<Omit<Prompt, "id" | "createdAt">>) => {
    setState((s) => ({ ...s, prompts: updatePrompt(s.prompts, id, patch) }));
  }, []);
  const removePrompt = useCallback((id: string) => {
    setState((s) => ({ ...s, prompts: deletePrompt(s.prompts, id) }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Notes                                                              */
  /* ------------------------------------------------------------------ */
  const addNote = useCallback((title = "", body = "") => {
    const n = createNote(title, body);
    setState((s) => ({ ...s, notes: [n, ...s.notes] }));
    return n;
  }, []);
  const editNote = useCallback((id: string, patch: Partial<Pick<Note, "title" | "body" | "category" | "tags" | "pinned" | "favorite" | "projectId">>) => {
    setState((s) => ({ ...s, notes: updateNote(s.notes, id, patch) }));
  }, []);
  const removeNote = useCallback((id: string) => {
    setState((s) => ({ ...s, notes: deleteNote(s.notes, id) }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Tools                                                              */
  /* ------------------------------------------------------------------ */
  const addTool = useCallback((name: string, description: string, category: string, icon: string, schema = {}) => {
    const t = createTool(name, description, category, icon, schema);
    setState((s) => ({ ...s, tools: [t, ...s.tools] }));
    return t;
  }, []);
  const editTool = useCallback((id: string, patch: Partial<Omit<Tool, "id">>) => {
    setState((s) => ({ ...s, tools: updateTool(s.tools, id, patch) }));
  }, []);
  const removeTool = useCallback((id: string) => {
    setState((s) => ({ ...s, tools: deleteTool(s.tools, id) }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Settings                                                           */
  /* ------------------------------------------------------------------ */
  const saveSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  /* ------------------------------------------------------------------ */
  /* Backup / restore                                                   */
  /* ------------------------------------------------------------------ */
  const exportAll = useCallback(() => {
    return buildBackup(stateRef.current, stateRef.current.settings.includeKeysInExport);
  }, []);

  const importBackup = useCallback((input: unknown, overwrite = false) => {
    const backup = parseBackup(input);
    const importedKeys: Record<string, string> = {};
    if (backup.includeSecrets) {
      for (const provider of backup.state.providers) {
        if (provider?.id && typeof provider.apiKey === "string" && provider.apiKey.trim()) {
          setSecret(provider.id, provider.apiKey.trim());
          importedKeys[provider.id] = provider.apiKey.trim();
        }
      }
    }
    if (Object.keys(importedKeys).length) {
      setSecrets((previous) => ({ ...previous, ...importedKeys }));
    }
    setState((previous) => {
      const merged = mergeBackup(previous, backup, overwrite);
      merged.providers = merged.providers.map(({ apiKey: _apiKey, ...provider }) => provider);
      return merged;
    });
  }, []);

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */
  const activeConversation = state.conversations.find((c) => c.id === state.activeConversationId) || null;

  return {
    ...state,
    providers: state.providers.map((provider) => ({ ...provider, apiKey: secrets[provider.id] || "" })),
    ready,
    thinking,
    streamingText,
    error,
    activeConversation,
    /* chat */
    send,
    stop,
    /* conversations */
    newConversation,
    setActiveConversation,
    renameConversation,
    deleteConversation: deleteConversationAction,
    pinConversation,
    archiveConversation,
    favoriteConversation,
    moveConversationToProject,
    clearConversation,
    /* providers */
    addProvider,
    saveProvider,
    removeProvider,
    testProvider,
    /* memory */
    addMemory,
    editMemory,
    removeMemory,
    /* projects */
    addProject,
    editProject,
    removeProject,
    /* prompts */
    addPrompt,
    editPrompt,
    removePrompt,
    /* notes */
    addNote,
    editNote,
    removeNote,
    /* tools */
    addTool,
    editTool,
    removeTool,
    /* settings */
    saveSettings,
    /* backup */
    exportAll,
    importBackup,
  };
}

/**
 * AI provider layer.
 *
 * Demo provider works fully offline. Custom providers use the OpenAI Chat
 * Completions wire format (including OpenAI-compatible gateways such as
 * OpenRouter, Groq, Gemini's compatibility endpoint and local Ollama).
 *
 * Abort and timeout signals remain active until the response body has been
 * completely consumed, not merely until response headers arrive.
 */
import type { AIProviderConfig, ChatMessage } from "./types";
import { newId } from "./workspace";

export interface AIProvider {
  reply(history: ChatMessage[], signal?: AbortSignal): Promise<string>;
  stream(history: ChatMessage[], signal?: AbortSignal, onChunk?: (chunk: string) => void): Promise<string>;
}

export class ProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProviderError";
  }
}

export const demoProvider: AIProvider = {
  async reply(history) {
    const last = [...history].reverse().find((m) => m.role === "user")?.content.trim() ?? "";
    if (!last) return "Ask me anything, or save a note from the Notes tab.";
    return (
      `You said: "${last.length > 120 ? `${last.slice(0, 117)}...` : last}"\n\n` +
      "I'm running in demo mode, so I can't think this through yet. " +
      "Open Settings and connect an OpenAI-compatible endpoint to get real answers."
    );
  },
  async stream(history, signal, onChunk) {
    const text = await this.reply(history);
    const words = text.split(/(\s+)/);
    let full = "";
    for (const word of words) {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      full += word;
      onChunk?.(word);
      await new Promise((resolve) => setTimeout(resolve, 24));
    }
    return full;
  },
};

function buildBody(provider: AIProviderConfig, history: ChatMessage[], stream: boolean): Record<string, unknown> {
  return {
    model: provider.model,
    messages: history.map((message) => ({ role: message.role, content: message.content })),
    stream,
  };
}

interface ManagedResponse {
  response: Response;
  cleanup: () => void;
  timedOut: () => boolean;
  timeoutMs: number;
}

export function customProvider(provider: AIProviderConfig, streamingEnabled = true): AIProvider {
  const endpoint = provider.endpoint?.trim() || "https://api.openai.com/v1/chat/completions";
  const apiKey = provider.apiKey || "";

  async function doFetch(history: ChatMessage[], signal?: AbortSignal, streaming = false): Promise<ManagedResponse> {
    if (!apiKey.trim()) throw new ProviderError("Add your API key in Settings first.");
    if (!endpoint.startsWith("https://") && !endpoint.startsWith("http://")) {
      throw new ProviderError("The endpoint must start with https:// or http://.");
    }
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");

    const controller = new AbortController();
    const timeoutMs = Number.isFinite(provider.timeout) && provider.timeout > 0 ? provider.timeout : 30_000;
    let timedOut = false;
    let cleaned = false;
    const onAbort = () => controller.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onAbort);
    };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(buildBody(provider, history, streaming)),
      });
      if (!response.ok) {
        cleanup();
        throw new ProviderError(`The AI endpoint returned an error (${response.status}).`);
      }
      return { response, cleanup, timedOut: () => timedOut, timeoutMs };
    } catch (error) {
      cleanup();
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      if (timedOut) throw new ProviderError(`The AI endpoint timed out after ${Math.round(timeoutMs / 1000)} seconds.`);
      if (error instanceof ProviderError) throw error;
      throw new ProviderError("Couldn't reach the AI endpoint. Check your connection, endpoint URL and CORS settings.");
    }
  }

  return {
    async reply(history, signal) {
      const managed = await doFetch(history, signal, false);
      try {
        const data = (await managed.response.json()) as {
          choices?: { message?: { content?: string | Array<{ type?: string; text?: string }> } }[];
        };
        const content = data.choices?.[0]?.message?.content;
        const text = typeof content === "string"
          ? content
          : Array.isArray(content)
            ? content.map((part) => part.text || "").join("")
            : "";
        if (!text.trim()) throw new ProviderError("The AI endpoint returned an empty response.");
        return text;
      } catch (error) {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        if (managed.timedOut()) throw new ProviderError(`The AI endpoint timed out after ${Math.round(managed.timeoutMs / 1000)} seconds.`);
        if (error instanceof ProviderError) throw error;
        throw new ProviderError("The AI endpoint returned an invalid response.");
      } finally {
        managed.cleanup();
      }
    },

    async stream(history, signal, onChunk) {
      if (!streamingEnabled) {
        const text = await this.reply(history, signal);
        onChunk?.(text);
        return text;
      }

      const managed = await doFetch(history, signal, true);
      const reader = managed.response.body?.getReader();
      if (!reader) {
        try {
          const data = (await managed.response.json()) as { choices?: { message?: { content?: string } }[] };
          const text = data.choices?.[0]?.message?.content || "";
          if (!text.trim()) throw new ProviderError("The AI endpoint returned an empty response.");
          onChunk?.(text);
          return text;
        } finally {
          managed.cleanup();
        }
      }

      const decoder = new TextDecoder();
      let full = "";
      let buffer = "";
      let streamFinished = false;
      const consumeLine = (line: string): boolean => {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) return false;
        const payload = trimmed.slice(5).trim();
        if (payload === "[DONE]") return true;
        if (!payload) return false;
        try {
          const data = JSON.parse(payload) as {
            choices?: { delta?: { content?: string }; message?: { content?: string } }[];
          };
          const chunk = data.choices?.[0]?.delta?.content ?? data.choices?.[0]?.message?.content ?? "";
          if (chunk) {
            full += chunk;
            onChunk?.(chunk);
          }
        } catch {
          // Ignore malformed/incomplete SSE events; valid events are newline-delimited.
        }
        return false;
      };

      try {
        while (true) {
          if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
          let result: ReadableStreamReadResult<Uint8Array>;
          try {
            result = await reader.read();
          } catch (error) {
            if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
            throw error;
          }
          if (result.done) {
            buffer += decoder.decode();
            if (buffer.trim()) streamFinished = consumeLine(buffer);
            break;
          }
          buffer += decoder.decode(result.value, { stream: true });
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (consumeLine(line)) {
              streamFinished = true;
              await reader.cancel().catch(() => undefined);
              break;
            }
          }
          if (streamFinished) break;
        }
        if (!full.trim()) throw new ProviderError("The AI endpoint returned an empty response.");
        return full;
      } catch (error) {
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        if (managed.timedOut()) throw new ProviderError(`The AI endpoint timed out after ${Math.round(managed.timeoutMs / 1000)} seconds.`);
        if (error instanceof ProviderError) throw error;
        throw new ProviderError("The streaming response was interrupted. Try again.");
      } finally {
        managed.cleanup();
        try { reader.releaseLock(); } catch { /* reader may already be cancelled */ }
      }
    },
  };
}

export function getProvider(provider: AIProviderConfig | null, stream = true): AIProvider {
  if (!provider || provider.type === "demo") return demoProvider;
  return customProvider(provider, stream);
}

/** Backward-compatible helper for older integrations. */
export function getProviderFromSettings(settings: { provider: "demo" | "custom"; endpoint: string; model: string; apiKey: string }): AIProvider {
  if (settings.provider === "demo") return demoProvider;
  const config: AIProviderConfig = {
    id: newId("legacy"),
    name: "Custom",
    type: "custom",
    endpoint: settings.endpoint,
    model: settings.model,
    models: [],
    apiKey: settings.apiKey,
    timeout: 30_000,
    enabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  return customProvider(config, true);
}

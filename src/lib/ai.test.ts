import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { ProviderError, customProvider, demoProvider, getProvider } from "./ai";
import { DEFAULT_PROVIDER } from "./types";
import { createMessage } from "./workspace";

const history = [createMessage("user", "hello there")];
const custom = { ...DEFAULT_PROVIDER, type: "custom" as const, apiKey: "sk-test", model: "gpt-4o-mini" };
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("providers", () => {
  it("selects the provider from settings", () => {
    assert.equal(getProvider({ ...DEFAULT_PROVIDER, type: "demo" }), demoProvider);
    assert.notEqual(getProvider(custom), demoProvider);
  });

  it("demo provider echoes the latest user message offline", async () => {
    const output = await demoProvider.reply(history);
    assert.match(output, /hello there/);
  });

  it("custom provider requires an API key", async () => {
    await assert.rejects(customProvider({ ...custom, apiKey: " " }).reply(history), ProviderError);
  });

  it("custom provider returns the completion text and sends the expected request", async () => {
    let request: RequestInit | undefined;
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      request = init;
      return new Response(JSON.stringify({ choices: [{ message: { content: "hi!" } }] }), { status: 200 });
    }) as typeof fetch;

    assert.equal(await customProvider(custom).reply(history), "hi!");
    assert.equal((request?.headers as Record<string, string>).Authorization, "Bearer sk-test");
    assert.deepEqual(JSON.parse(String(request?.body)).messages, [{ role: "user", content: "hello there" }]);
  });

  it("keeps cancellation active after streaming response headers arrive", async () => {
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const requestSignal = init?.signal as AbortSignal;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          requestSignal.addEventListener("abort", () => {
            controller.error(new DOMException("Aborted", "AbortError"));
          }, { once: true });
        },
      });
      return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
    }) as typeof fetch;

    const controller = new AbortController();
    const pending = customProvider(custom).stream(history, controller.signal);
    await new Promise((resolve) => setTimeout(resolve, 0));
    controller.abort();
    await assert.rejects(pending, (error: unknown) => error instanceof Error && error.name === "AbortError");
  });

  it("parses a final SSE event even when it has no trailing newline", async () => {
    const payload = [
      'data: {"choices":[{"delta":{"content":"Hello"}}]}',
      "",
      "data: [DONE]",
    ].join("\n");
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode(payload));
        controller.close();
      },
    });
    globalThis.fetch = (async () => new Response(body, { status: 200 })) as typeof fetch;
    assert.equal(await customProvider(custom).stream(history), "Hello");
  });

  it("surfaces HTTP and network failures", async () => {
    globalThis.fetch = (async () => new Response("unauthorized", { status: 401 })) as typeof fetch;
    await assert.rejects(customProvider(custom).reply(history), /401/);
    globalThis.fetch = (async () => { throw new TypeError("network"); }) as typeof fetch;
    await assert.rejects(customProvider(custom).reply(history), /reach/i);
  });
});

"use client";

import { useState, useCallback } from "react";
import type { useWorkspace as UseWorkspace } from "@/lib/useWorkspace";

type WS = ReturnType<typeof UseWorkspace>;


/** A small arithmetic parser: calculator input is never executed as JavaScript. */
function evaluateArithmetic(source: string): number {
  const input = source.replace(/\s+/g, "");
  if (!input || input.length > 160) throw new Error("Enter a short arithmetic expression.");
  const tokens = input.match(/(?:\d+(?:\.\d*)?|\.\d+|[()+\-*/%^])/g) || [];
  if (tokens.join("") !== input) throw new Error("Only numbers, parentheses and + − × ÷ % ^ are supported.");
  let index = 0;
  const peek = () => tokens[index];
  const take = () => tokens[index++];
  const primary = (): number => {
    const token = take();
    if (token === "(") {
      const value = expression();
      if (take() !== ")") throw new Error("Missing closing parenthesis.");
      return value;
    }
    if (token === "+") return primary();
    if (token === "-") return -primary();
    if (!token || !/^\d+(?:\.\d*)?$|^\.\d+$/.test(token)) throw new Error("Expected a number.");
    return Number(token);
  };
  const power = (): number => {
    const left = primary();
    if (peek() === "^") {
      take();
      return left ** unary();
    }
    return left;
  };
  const unary = (): number => {
    if (peek() === "+") { take(); return unary(); }
    if (peek() === "-") { take(); return -unary(); }
    return power();
  };
  const term = (): number => {
    let value = unary();
    while (["*", "/", "%"].includes(peek() || "")) {
      const operator = take();
      const right = unary();
      if ((operator === "/" || operator === "%") && right === 0) throw new Error("Division by zero is not defined.");
      value = operator === "*" ? value * right : operator === "/" ? value / right : value % right;
    }
    return value;
  };
  function expression(): number {
    let value = term();
    while (peek() === "+" || peek() === "-") {
      const operator = take();
      const right = term();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }
  const result = expression();
  if (index !== tokens.length) throw new Error(`Unexpected token: ${tokens[index]}`);
  if (!Number.isFinite(result)) throw new Error("The result is outside the supported numeric range.");
  return Number.parseFloat(result.toPrecision(12));
}

interface ToolDef {
  id: string;
  name: string;
  icon: string;
  description: string;
  category: string;
  run: (input: string) => string;
}

const TOOLS: ToolDef[] = [
  {
    id: "calc",
    name: "Calculator",
    icon: "🧮",
    description: "Evaluate math expressions",
    category: "Math",
    run: (input) => {
      try {
        return String(evaluateArithmetic(input));
      } catch (e) {
        return "Error: " + (e as Error).message;
      }
    },
  },
  {
    id: "json-format",
    name: "JSON Formatter",
    icon: "📋",
    description: "Pretty-print JSON",
    category: "Data",
    run: (input) => {
      try {
        return JSON.stringify(JSON.parse(input), null, 2);
      } catch (e) {
        return "Error: " + (e as Error).message;
      }
    },
  },
  {
    id: "base64-enc",
    name: "Base64 Encode",
    icon: "🔐",
    description: "Encode text to Base64",
    category: "Encoding",
    run: (input) => {
      try {
        return btoa(unescape(encodeURIComponent(input)));
      } catch (e) {
        return "Error: " + (e as Error).message;
      }
    },
  },
  {
    id: "base64-dec",
    name: "Base64 Decode",
    icon: "🔓",
    description: "Decode Base64 to text",
    category: "Encoding",
    run: (input) => {
      try {
        return decodeURIComponent(escape(atob(input.trim())));
      } catch (e) {
        return "Error: " + (e as Error).message;
      }
    },
  },
  {
    id: "url-enc",
    name: "URL Encode",
    icon: "🔗",
    description: "Encode URL components",
    category: "Encoding",
    run: (input) => encodeURIComponent(input),
  },
  {
    id: "url-dec",
    name: "URL Decode",
    icon: "🔗",
    description: "Decode URL components",
    category: "Encoding",
    run: (input) => {
      try {
        return decodeURIComponent(input);
      } catch (e) {
        return "Error: " + (e as Error).message;
      }
    },
  },
  {
    id: "count",
    name: "Text Analyzer",
    icon: "📊",
    description: "Count chars, words, lines",
    category: "Text",
    run: (input) => {
      const chars = input.length;
      const words = input.trim().split(/\s+/).filter(Boolean).length;
      const lines = input.split("\n").length;
      const sentences = input.split(/[.!?]+/).filter((s) => s.trim()).length;
      return `Characters: ${chars}\nWords: ${words}\nLines: ${lines}\nSentences: ${sentences}`;
    },
  },
  {
    id: "md-preview",
    name: "Markdown Preview",
    icon: "📝",
    description: "Preview markdown as HTML",
    category: "Text",
    run: (input) => {
      // Minimal markdown-to-html converter.
      let html = input
        .replace(/^### (.*$)/gm, "<h3>$1</h3>")
        .replace(/^## (.*$)/gm, "<h2>$1</h2>")
        .replace(/^# (.*$)/gm, "<h1>$1</h1>")
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em>$1</em>")
        .replace(/`(.*?)`/g, "<code>$1</code>")
        .replace(/\n/g, "<br>");
      return html;
    },
  },
  {
    id: "timestamp",
    name: "Timestamp Converter",
    icon: "🕐",
    description: "Convert epoch to date",
    category: "Time",
    run: (input) => {
      const n = Number(input.trim());
      if (isNaN(n)) {
        return "Error: not a number";
      }
      const ms = n < 1e12 ? n * 1000 : n;
      const d = new Date(ms);
      return `ISO: ${d.toISOString()}\nLocal: ${d.toLocaleString()}\nUnix: ${Math.floor(ms / 1000)}`;
    },
  },
  {
    id: "color-conv",
    name: "Color Converter",
    icon: "🎨",
    description: "Convert hex to RGB/HSL",
    category: "Design",
    run: (input) => {
      const hex = input.trim().replace("#", "");
      if (hex.length !== 6 && hex.length !== 3) return "Error: invalid hex";
      const h = hex.length === 3 ? hex.split("").map((c) => c + c).join("") : hex;
      const r = parseInt(h.slice(0, 2), 16);
      const g = parseInt(h.slice(2, 4), 16);
      const b = parseInt(h.slice(4, 6), 16);
      return `RGB: ${r}, ${g}, ${b}\nHex: #${h.toUpperCase()}`;
    },
  },
];

export function ToolsView({ ws }: { ws: WS }) {
  const [active, setActive] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const tool = TOOLS.find((t) => t.id === active);

  const run = useCallback(() => {
    if (!tool) return;
    const result = tool.run(input);
    setOutput(result);
    ws.editTool?.(tool.id, {} as any);
  }, [tool, input, ws]);

  return (
    <div className="view-pane nd-fade-in">
      <header className="mb-4">
        <h1 className="text-xl font-bold">Tools Center</h1>
        <p className="text-xs text-[var(--nd-text-muted)]">{TOOLS.length} tools available</p>
      </header>

      {!active ? (
        <div className="grid grid-cols-2 gap-3">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              onClick={() => { setActive(t.id); setInput(""); setOutput(""); }}
              className="glass-card flex flex-col gap-1 p-3 text-left transition-transform hover:scale-[1.02]"
            >
              <span className="text-2xl">{t.icon}</span>
              <span className="font-medium">{t.name}</span>
              <span className="text-[10px] text-[var(--nd-text-muted)]">{t.description}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          <button onClick={() => setActive(null)} className="text-sm text-[var(--nd-primary)]">
            ‹ Back to tools
          </button>
          <h2 className="text-lg font-bold">{tool?.icon} {tool?.name}</h2>
          <p className="text-sm text-[var(--nd-text-muted)]">{tool?.description}</p>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Input…"
            className="nd-input min-h-[120px]"
          />
          <button onClick={run} className="btn btn-primary w-full">
            Run
          </button>
          {output && (
            <div className="glass-card p-3">
              <pre className="whitespace-pre-wrap break-words text-sm">{output}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

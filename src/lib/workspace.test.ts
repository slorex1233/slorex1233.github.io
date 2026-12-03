import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_HISTORY,
  applyPromptVariables,
  createMemory,
  createMessage,
  createNote,
  createProject,
  createPrompt,
  deleteMemory,
  deleteNote,
  deleteProject,
  newId,
  noteTitle,
  searchMemory,
  searchNotes,
  trimHistory,
  updateMemory,
  updateNote,
  updateProject,
} from "./workspace";

describe("newId", () => {
  it("produces unique ids", () => {
    const ids = new Set(Array.from({ length: 500 }, () => newId("x")));
    assert.equal(ids.size, 500);
  });
});

describe("messages", () => {
  it("creates a message with role, content and timestamp", () => {
    const message = createMessage("user", "hi", 123);
    assert.deepEqual(
      { role: message.role, content: message.content, createdAt: message.createdAt },
      { role: "user", content: "hi", createdAt: 123 },
    );
  });

  it("trims history to the most recent messages", () => {
    const all = Array.from({ length: MAX_HISTORY + 10 }, (_, index) => createMessage("user", String(index)));
    const trimmed = trimHistory(all);
    assert.equal(trimmed.length, MAX_HISTORY);
    assert.equal(trimmed.at(-1)?.content, String(MAX_HISTORY + 9));
  });

  it("leaves short history untouched", () => {
    const few = [createMessage("user", "a")];
    assert.equal(trimHistory(few), few);
  });
});

describe("notes", () => {
  it("creates, updates and deletes", () => {
    const note = createNote("T", "B", 1);
    const updated = updateNote([note], note.id, { body: "B2" }, 5);
    assert.deepEqual(
      { title: updated[0].title, body: updated[0].body, createdAt: updated[0].createdAt, updatedAt: updated[0].updatedAt },
      { title: "T", body: "B2", createdAt: 1, updatedAt: 5 },
    );
    assert.deepEqual(deleteNote(updated, note.id), []);
  });

  it("only touches the targeted note", () => {
    const first = createNote("a", "", 1);
    const second = createNote("b", "", 1);
    const output = updateNote([first, second], first.id, { title: "A!" }, 9);
    assert.equal(output[1], second);
  });

  it("derives a display title", () => {
    assert.equal(noteTitle(createNote("  Plan  ", "x")), "Plan");
    assert.equal(noteTitle(createNote("", "\nfirst line\nsecond")), "first line");
    assert.equal(noteTitle(createNote("", "")), "Untitled note");
  });

  it("searches title and body case-insensitively, newest first", () => {
    const old = createNote("Groceries", "milk and eggs", 1);
    const middle = createNote("Ideas", "Build a PWA", 2);
    const newest = createNote("Trip", "pack a charger", 3);
    const notes = [old, middle, newest];
    assert.deepEqual(searchNotes(notes, "pwa").map((note) => note.title), ["Ideas"]);
    assert.deepEqual(searchNotes(notes, "GROC").map((note) => note.title), ["Groceries"]);
    assert.deepEqual(searchNotes(notes, "").map((note) => note.title), ["Trip", "Ideas", "Groceries"]);
    assert.deepEqual(searchNotes(notes, "zzz"), []);
  });
});

describe("memory", () => {
  it("creates, updates and deletes memory records", () => {
    const memory = createMemory("Remember this", "fact", ["tag1"]);
    assert.equal(memory.content, "Remember this");
    assert.equal(memory.category, "fact");
    assert.equal(memory.enabled, true);
    const updated = updateMemory([memory], memory.id, { content: "Updated", pinned: true });
    assert.equal(updated[0].content, "Updated");
    assert.equal(updated[0].pinned, true);
    assert.deepEqual(deleteMemory(updated, memory.id), []);
  });

  it("searches memory by content and tags", () => {
    const first = createMemory("Hello world", "general");
    const second = createMemory("Goodbye", "general", ["farewell"]);
    const records = [first, second];
    assert.deepEqual(searchMemory(records, "hello").map((item) => item.content), ["Hello world"]);
    assert.deepEqual(searchMemory(records, "farewell").map((item) => item.content), ["Goodbye"]);
  });
});

describe("projects", () => {
  it("creates and updates projects", () => {
    const project = createProject("My project", "desc");
    assert.equal(project.name, "My project");
    const updated = updateProject([project], project.id, { name: "Renamed" });
    assert.equal(updated[0].name, "Renamed");
    assert.deepEqual(deleteProject(updated, project.id), []);
  });
});

describe("prompts", () => {
  it("extracts variables from prompt content", () => {
    const prompt = createPrompt("Test", "Hello {name}, your age is {age}");
    assert.deepEqual(prompt.variables, ["name", "age"]);
  });

  it("applies variables", () => {
    assert.equal(applyPromptVariables("Hello {name}!", { name: "World" }), "Hello World!");
  });
});

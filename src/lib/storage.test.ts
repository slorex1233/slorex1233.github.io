import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_STATE } from "./types";
import { buildBackup, mergeBackup, parseBackup } from "./storage";

const makeBackup = () => buildBackup({
  ...EMPTY_STATE,
  conversations: [{
    id: "conversation-1",
    title: "Backup test",
    providerId: "demo",
    model: "demo-local",
    messages: [],
    createdAt: 1,
    updatedAt: 1,
    pinned: false,
    archived: false,
    favorite: false,
  }],
});

describe("backup validation", () => {
  it("parses a generated backup object and JSON string", () => {
    const backup = makeBackup();
    assert.equal(parseBackup(backup).state.conversations.length, 1);
    assert.equal(parseBackup(JSON.stringify(backup)).version, 1);
  });

  it("rejects invalid JSON and malformed collections", () => {
    assert.throws(() => parseBackup("not-json"), /valid JSON/i);
    assert.throws(() => parseBackup({ version: 1, exportedAt: 1, state: {} }), /conversations/i);
  });

  it("excludes provider credentials from ordinary backups", () => {
    const state = {
      ...EMPTY_STATE,
      providers: [{ ...EMPTY_STATE.providers[0], apiKey: "sensitive-test-value" }],
    };
    const serialized = JSON.stringify(buildBackup(state));
    assert.equal(serialized.includes("sensitive-test-value"), false);
  });

  it("rejects entries without stable ids before changing workspace data", () => {
    const backup = makeBackup();
    backup.state.notes = [{
      id: "",
      title: "Bad note",
      body: "",
      category: "",
      tags: [],
      pinned: false,
      favorite: false,
      createdAt: 1,
      updatedAt: 1,
    }];
    assert.throws(() => parseBackup(backup), /notes/i);
  });
});

describe("backup merge", () => {
  it("merges by id without duplicating existing records", () => {
    const backup = makeBackup();
    const current = { ...EMPTY_STATE, conversations: [backup.state.conversations[0]], notes: [] };
    assert.equal(mergeBackup(current, backup, false).conversations.length, 1);
  });

  it("restores the backup workspace in replace mode", () => {
    const backup = makeBackup();
    assert.deepEqual(mergeBackup(EMPTY_STATE, backup, true).conversations.map((item) => item.id), ["conversation-1"]);
  });
});

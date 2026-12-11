import test from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../js/storage.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("题库、考试会话与历史记录可持久化", () => {
  const storage = createStorage(memoryStorage());
  const bank = [{ id: "1" }];
  const session = { id: "session-1", answers: {} };
  assert.equal(storage.saveBank(bank), true);
  assert.deepEqual(storage.loadBank([]), bank);
  assert.equal(storage.saveSession(session), true);
  assert.deepEqual(storage.loadSession(), session);
  assert.deepEqual(storage.addHistory({ id: "record-1", score: 100 }), [{ id: "record-1", score: 100 }]);
  storage.clearSession();
  assert.equal(storage.loadSession(), null);
});

test("历史记录最多保留 100 条且相同 ID 不重复", () => {
  const storage = createStorage(memoryStorage());
  for (let index = 0; index < 105; index += 1) storage.addHistory({ id: `record-${index}`, score: index });
  storage.addHistory({ id: "record-104", score: 100 });
  const history = storage.loadHistory();
  assert.equal(history.length, 100);
  assert.equal(history.filter((record) => record.id === "record-104").length, 1);
  assert.equal(history[0].score, 100);
});

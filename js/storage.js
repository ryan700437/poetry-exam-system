const KEYS = Object.freeze({
  bank: "poetryExam.bank.v1",
  history: "poetryExam.history.v1",
  session: "poetryExam.session.v1",
});

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

export function createStorage(storage = globalThis.localStorage) {
  function read(key, fallback) {
    try {
      const raw = storage?.getItem(key);
      return raw === null ? clone(fallback) : JSON.parse(raw);
    } catch {
      return clone(fallback);
    }
  }

  function write(key, value) {
    try {
      storage?.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  return {
    loadBank(defaultBank) {
      return read(KEYS.bank, defaultBank);
    },
    saveBank(bank) {
      return write(KEYS.bank, bank);
    },
    loadHistory() {
      const history = read(KEYS.history, []);
      return Array.isArray(history) ? history : [];
    },
    addHistory(record) {
      const history = this.loadHistory();
      const next = [record, ...history.filter((item) => item.id !== record.id)].slice(0, 100);
      write(KEYS.history, next);
      return next;
    },
    removeHistory(id) {
      const next = this.loadHistory().filter((record) => record.id !== id);
      write(KEYS.history, next);
      return next;
    },
    loadSession() {
      return read(KEYS.session, null);
    },
    saveSession(session) {
      return write(KEYS.session, session);
    },
    clearSession() {
      try {
        storage?.removeItem(KEYS.session);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export { KEYS };

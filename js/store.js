/* เก็บข้อมูลใน IndexedDB ของเบราว์เซอร์ (รองรับรูปจำนวนมากกว่า localStorage) */
(function () {
  const DB = "gryffindor-yearbook", STORE = "kv";
  let dbp;
  function db() {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open(DB, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(STORE);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbp;
  }
  async function get(key) {
    const d = await db();
    return new Promise((res, rej) => {
      const r = d.transaction(STORE).objectStore(STORE).get(key);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function set(key, val) {
    const d = await db();
    return new Promise((res, rej) => {
      const t = d.transaction(STORE, "readwrite");
      t.objectStore(STORE).put(val, key);
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    });
  }
  async function del(key) {
    const d = await db();
    return new Promise((res) => {
      const t = d.transaction(STORE, "readwrite");
      t.objectStore(STORE).delete(key);
      t.oncomplete = () => res();
    });
  }

  const clone = (o) => JSON.parse(JSON.stringify(o));

  window.YBStore = {
    async load() {
      try {
        const saved = await get("data");
        if (saved) {
          // เติมช่องข้อมูลใหม่ที่ข้อมูลเก่ายังไม่มี (เช่น ศาสตราจารย์ประจำบ้าน)
          const def = clone(window.YB_DEFAULTS);
          saved.site = Object.assign({}, def.site, saved.site);
          return saved;
        }
      } catch (e) { console.warn("IndexedDB unavailable", e); }
      return clone(window.YB_DEFAULTS);
    },
    save: (data) => set("data", data),
    reset: () => del("data"),
    getAuth: async () => (await get("auth").catch(() => null)) || clone(window.YB_ADMIN),
    setAuth: (auth) => set("auth", auth),
    defaults: () => clone(window.YB_DEFAULTS),
  };

  window.sha256 = async function (text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
})();

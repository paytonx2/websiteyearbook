/* =========================================================
   ที่เก็บข้อมูลของเว็บ
   - โหมด supabase: ทุกคนเห็นข้อมูลเดียวกัน, แอดมินล็อคอินด้วยอีเมล/รหัสผ่านของ Supabase
   - โหมด local:    เก็บใน IndexedDB ของเบราว์เซอร์เครื่องนี้ (ใช้เมื่อยังไม่ได้ตั้งค่า js/config.js)
   ========================================================= */
(function () {
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const cfg = window.YB_SUPABASE || {};
  const sb = cfg.url && cfg.key && window.supabase ? window.supabase.createClient(cfg.url, cfg.key) : null;
  if (cfg.url && cfg.key && !window.supabase) console.warn("โหลด Supabase ไม่สำเร็จ — ใช้โหมด local แทน");

  /* ---------- IndexedDB (โหมด local + ใช้ย้ายข้อมูลเก่าขึ้น Supabase) ---------- */
  const DB = "gryffindor-yearbook", STORE = "kv";
  let dbp;
  function idb() {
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
    const d = await idb();
    return new Promise((res, rej) => {
      const r = d.transaction(STORE).objectStore(STORE).get(key);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function set(key, val) {
    const d = await idb();
    return new Promise((res, rej) => {
      const t = d.transaction(STORE, "readwrite");
      t.objectStore(STORE).put(val, key);
      t.oncomplete = () => res();
      t.onerror = () => rej(t.error);
    });
  }
  async function del(key) {
    const d = await idb();
    return new Promise((res) => {
      const t = d.transaction(STORE, "readwrite");
      t.objectStore(STORE).delete(key);
      t.oncomplete = () => res();
    });
  }

  /* เติมช่องข้อมูลใหม่ที่ข้อมูลเก่ายังไม่มี (เช่น ศาสตราจารย์ประจำบ้าน) */
  function withDefaults(saved) {
    const def = clone(window.YB_DEFAULTS);
    if (!saved) return def;
    saved.site = Object.assign({}, def.site, saved.site);
    saved.members = saved.members || [];
    saved.gallery = saved.gallery || [];
    return saved;
  }

  /* ---------- รูปภาพ: data:URL -> ไฟล์ใน Supabase Storage ---------- */
  async function uploadDataUrl(dataUrl) {
    const blob = await (await fetch(dataUrl)).blob();
    const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
    const path = `img/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await sb.storage.from(cfg.bucket).upload(path, blob, { contentType: blob.type, cacheControl: "31536000" });
    if (error) throw new Error("อัปโหลดรูปไม่สำเร็จ: " + error.message);
    return sb.storage.from(cfg.bucket).getPublicUrl(path).data.publicUrl;
  }
  /* อัปโหลดรูปทุกรูปที่ยังเป็น data:URL (รูปที่เพิ่งเลือก หรือรูปจากข้อมูลเก่า) แล้วแทนที่ด้วยลิงก์ */
  async function uploadPendingImages(data, onProgress) {
    const slots = [];
    data.members.forEach((m) => slots.push([m, "photo"]));
    data.gallery.forEach((g) => slots.push([g, "src"]));
    if (data.site.professor) slots.push([data.site.professor, "photo"]);
    const pending = slots.filter(([o, k]) => typeof o[k] === "string" && o[k].startsWith("data:"));
    let done = 0;
    for (const [o, k] of pending) {
      o[k] = await uploadDataUrl(o[k]);
      onProgress && onProgress(++done, pending.length);
    }
    return pending.length;
  }

  const remote = {
    mode: "supabase",
    async load() {
      const { data, error } = await sb.from("yearbook").select("data").eq("id", cfg.row).maybeSingle();
      if (error) throw error;
      return withDefaults(data && data.data);
    },
    async save(data, onProgress) {
      await uploadPendingImages(data, onProgress);
      const { error } = await sb.from("yearbook").upsert({ id: cfg.row, data, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
    },
    async reset() {
      await remote.save(clone(window.YB_DEFAULTS));
    },
    async signIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
      if (!(await remote.isAdmin(data.user))) {
        await sb.auth.signOut();
        throw new Error("บัญชีนี้ยังไม่ได้รับสิทธิ์แอดมิน");
      }
    },
    async isAdmin(user) {
      if (!user) {
        const { data } = await sb.auth.getSession();
        user = data.session && data.session.user;
      }
      if (!user) return false;
      const { data } = await sb.from("admins").select("user_id").eq("user_id", user.id).maybeSingle();
      return !!data;
    },
    async signOut() { await sb.auth.signOut(); },
    async currentUser() {
      const { data } = await sb.auth.getSession();
      return data.session ? data.session.user.email : "";
    },
    async changePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw new Error(error.message);
    },
  };

  const SESSION = "yb-admin-session";
  const local = {
    mode: "local",
    async load() {
      try { return withDefaults(await get("data")); }
      catch (e) { console.warn("IndexedDB unavailable", e); return withDefaults(null); }
    },
    save: (data) => set("data", data),
    reset: () => del("data"),
    async signIn(username, password) {
      const auth = (await get("auth").catch(() => null)) || clone(window.YB_ADMIN);
      if (username !== auth.username || (await sha256(password)) !== auth.passwordHash)
        throw new Error("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      sessionStorage.setItem(SESSION, "1");
    },
    async isAdmin() { return sessionStorage.getItem(SESSION) === "1"; },
    async signOut() { sessionStorage.removeItem(SESSION); },
    async currentUser() { return ((await get("auth").catch(() => null)) || window.YB_ADMIN).username; },
    async changeCredentials(username, password) {
      await set("auth", { username, passwordHash: await sha256(password) });
    },
  };

  window.YBStore = Object.assign(sb ? remote : local, {
    defaults: () => clone(window.YB_DEFAULTS),
    /* ข้อมูลที่เคยกรอกไว้ในเบราว์เซอร์เครื่องนี้ (ใช้ย้ายขึ้น Supabase) */
    async loadLocalData() { try { return await get("data"); } catch { return null; } },
    uploadPendingImages: (data, onProgress) => (sb ? uploadPendingImages(data, onProgress) : Promise.resolve(0)),
  });

  window.sha256 = async function (text) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
})();

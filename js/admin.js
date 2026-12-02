/* ===== Admin: ล็อคอิน + แก้ไขข้อมูล ===== */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => YB.esc(s);
  const REMOTE = YBStore.mode === "supabase";
  const MBTI = ["", "INTJ","INTP","ENTJ","ENTP","INFJ","INFP","ENFJ","ENFP","ISTJ","ISFJ","ESTJ","ESFJ","ISTP","ISFP","ESTP","ESFP"];
  const CATS = [["events","Events"],["activities","Activities"],["portraits","Portraits"],["others","Others"]];
  let tab = "members", editing = null, galCat = "all";

  let saving = false;
  const save = async (msg = "บันทึกแล้ว") => {
    if (YB.loadFailed) { YB.toast("โหลดข้อมูลจากเซิร์ฟเวอร์ไม่สำเร็จ — รีเฟรชหน้าก่อนแก้ไข เพื่อไม่ให้ข้อมูลเดิมถูกทับ"); return false; }
    if (saving) { YB.toast("กำลังบันทึกอยู่ รอสักครู่…"); return false; }
    saving = true;
    try {
      if (REMOTE) YB.toast("กำลังบันทึก…");
      await YBStore.save(YB.data, (n, total) => YB.toast(`กำลังอัปโหลดรูป ${n}/${total}…`));
      YB.render(); YB.toast(msg); return true;
    } catch (e) { console.error(e); YB.toast("บันทึกไม่สำเร็จ: " + e.message); return false; }
    finally { saving = false; }
  };
  const uid = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- image resize ---------- */
  function readImage(file, max = 1200, q = 0.86) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, max / Math.max(img.width, img.height));
          const c = document.createElement("canvas");
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL("image/jpeg", q));
        };
        img.onerror = rej; img.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  /* ---------- login ---------- */
  const modal = $("#loginModal"), form = $("#loginForm");
  if (REMOTE) {
    form.username.type = "email";
    form.username.closest("label").firstChild.textContent = "Email";
  }
  function openLogin() { modal.hidden = false; $("#loginError").textContent = ""; form.reset(); setTimeout(() => form.username.focus(), 50); }
  modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) modal.hidden = true; });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector("[type=submit]");
    btn.disabled = true; $("#loginError").textContent = "";
    try { await YBStore.signIn(form.username.value.trim(), form.password.value); }
    catch (err) { $("#loginError").textContent = err.message; form.password.value = ""; return; }
    finally { btn.disabled = false; }
    document.body.classList.add("is-admin");
    modal.hidden = true;
    openPanel();
  });

  async function open() { (await YBStore.isAdmin().catch(() => false)) ? openPanel() : openLogin(); }
  $("#adminBtn").addEventListener("click", open);
  YBStore.isAdmin().then((ok) => ok && document.body.classList.add("is-admin")).catch(() => {});

  /* ---------- panel ---------- */
  const panel = $("#admin"), main = $("#adminMain");
  function openPanel() { panel.hidden = false; document.body.style.overflow = "hidden"; draw(); }
  function closePanel() { panel.hidden = true; document.body.style.overflow = ""; editing = null; }
  $("#adminClose").addEventListener("click", closePanel);
  $("#adminLogout").addEventListener("click", async () => {
    await YBStore.signOut(); document.body.classList.remove("is-admin"); closePanel(); YB.toast("ออกจากระบบแล้ว");
  });
  $$(".admin-side [data-tab]").forEach((b) => b.addEventListener("click", () => {
    tab = b.dataset.tab; editing = null;
    $$(".admin-side [data-tab]").forEach((x) => x.classList.toggle("active", x === b));
    draw();
  }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) modal.hidden = true; });

  function draw() {
    ({ members: drawMembers, gallery: drawGallery, site: drawSite, settings: drawSettings })[tab]();
    main.scrollTop = 0;
  }

  /* ---------- members ---------- */
  function drawMembers() {
    const auto = YB.data.site.memberSort !== "manual";
    const ms = YB.orderedMembers();
    main.innerHTML = `
      <div class="admin-bar"><div><h2>สมาชิก</h2><p class="hint">เพิ่ม/แก้ไขการ์ดสมาชิก · ตำแหน่งแรกจะแสดงบนการ์ด ส่วนทั้งหมดจะแสดงตอนเอาเมาส์ชี้</p></div>
        <button class="btn-gold" id="addMember">+ เพิ่มสมาชิก</button></div>
      <div class="sort-bar">
        <span class="sort-label">ลำดับบนหน้าเว็บ</span>
        <div class="chips" style="margin:0">
          <button data-sort="az" class="${auto ? "active" : ""}">A–Z อัตโนมัติ</button>
          <button data-sort="manual" class="${auto ? "" : "active"}">จัดลำดับเอง</button>
        </div>
        <small>${auto
          ? "เรียงตามชื่ออัตโนมัติ — กดลูกศร ↑ ↓ เพื่อเปลี่ยนเป็นจัดลำดับเอง"
          : "ใช้ลำดับที่จัดเอง — สมาชิกใหม่จะถูกแทรกตามตัวอักษรให้ แล้วค่อยเลื่อนได้"}</small>
      </div>
      <div id="editorSlot"></div>
      <div class="a-list">${ms.map((m, i) => `
        <div class="a-item" data-id="${esc(m.id)}">
          <img src="${esc(m.photo || "assets/badge.png")}" alt="" style="object-position:50% ${m.focus ?? 18}%" />
          <div><h4>${esc(m.name)}${m.sample ? ' <small style="color:#b39a78">(ตัวอย่าง)</small>' : ""}</h4>
            <p>${esc(m.year)}${m.mbti ? " · " + esc(m.mbti) : ""} · ${esc((m.positions || []).join(", "))}</p></div>
          <div class="a-actions">
            <button class="move" data-act="up" ${i === 0 ? "disabled" : ""} title="เลื่อนขึ้น">↑</button>
            <button class="move" data-act="down" ${i === ms.length - 1 ? "disabled" : ""} title="เลื่อนลง">↓</button>
            <button data-act="edit">แก้ไข</button><button class="del" data-act="del">ลบ</button></div>
        </div>`).join("") || '<p class="hint">ยังไม่มีสมาชิก</p>'}</div>`;
    main.querySelector(".sort-bar .chips").onclick = async (e) => {
      const b = e.target.closest("button[data-sort]"); if (!b || b.classList.contains("active")) return;
      if (b.dataset.sort === "az") {
        YB.data.site.memberSort = "az";
        await save("เรียงชื่อ A–Z อัตโนมัติแล้ว");
      } else {
        YB.data.members = YB.orderedMembers();
        YB.data.site.memberSort = "manual";
        await save("เปลี่ยนเป็นจัดลำดับเองแล้ว");
      }
      drawMembers();
    };
    $("#addMember").onclick = () => { editing = { id: uid("m"), name: "", year: YB.data.site.year, mbti: "", photo: "", positions: [], focus: 18, _new: true }; memberEditor(); };
    main.querySelector(".a-list").onclick = async (e) => {
      const b = e.target.closest("button[data-act]"); if (!b) return;
      const id = b.closest(".a-item").dataset.id, i = ms.findIndex((m) => m.id === id);
      const act = b.dataset.act;
      if (act === "edit") { editing = JSON.parse(JSON.stringify(ms[i])); memberEditor(); }
      if (act === "del" && confirm(`ลบ "${ms[i].name}" ออกจากหนังสือรุ่น?`)) {
        YB.data.members = YB.data.members.filter((m) => m.id !== id); await save("ลบแล้ว"); drawMembers();
      }
      if ((act === "up" && i > 0) || (act === "down" && i < ms.length - 1)) {
        const j = act === "up" ? i - 1 : i + 1;
        [ms[j], ms[i]] = [ms[i], ms[j]];
        const wasAuto = YB.data.site.memberSort !== "manual";
        YB.data.members = ms;                    // ms คือลำดับที่เห็นอยู่ ใช้เป็นลำดับใหม่
        YB.data.site.memberSort = "manual";
        await save(wasAuto ? "ย้ายแล้ว — เปลี่ยนเป็นจัดลำดับเอง" : "ย้ายแล้ว");
        drawMembers();
      }
    };
  }
  function memberEditor() {
    const m = editing, slot = $("#editorSlot");
    slot.innerHTML = `
      <form class="editor" id="mForm">
        <div class="preview"><div id="mPreview"></div>
          <label class="field">รูปโปรไฟล์<input type="file" name="photo" accept="image/*" /></label>
          <label class="field">ตำแหน่งรูป (ขึ้น/ลง)<input type="range" name="focus" min="0" max="100" value="${m.focus ?? 18}" /></label>
        </div>
        <div>
          <h3 style="margin-top:0;font-family:var(--thai);color:var(--gold-hi);font-weight:500">${m._new ? "เพิ่มสมาชิกใหม่" : "แก้ไขสมาชิก"}</h3>
          <label class="field">ชื่อ<input name="name" value="${esc(m.name)}" required placeholder="เช่น Adrian Pheyton" /></label>
          <div class="two">
            <label class="field">ปีการศึกษา<input name="year" value="${esc(m.year)}" /></label>
            <label class="field">MBTI<select name="mbti">${MBTI.map((t) => `<option ${t === m.mbti ? "selected" : ""} value="${t}">${t || "—"}</option>`).join("")}</select></label>
          </div>
          <label class="field">ตำแหน่งและหน้าที่<textarea name="positions" rows="5" placeholder="บรรทัดละ 1 ตำแหน่ง">${esc((m.positions || []).join("\n"))}</textarea>
            <small>บรรทัดละ 1 ตำแหน่ง — บรรทัดแรกจะแสดงบนหน้าการ์ด</small></label>
          <div class="form-actions"><button type="button" class="btn-ghost" id="mCancel">ยกเลิก</button><button class="btn-gold">บันทึก</button></div>
        </div>
      </form>`;
    const f = $("#mForm");
    const pv = () => {
      const pos = f.positions.value.split("\n").map((s) => s.trim()).filter(Boolean);
      $("#mPreview").innerHTML = YB.cardHTML({ name: f.name.value || "Name Surname", year: f.year.value, photo: m.photo,
        focus: +f.focus.value, positions: pos }, { static: true });
      YB.fitNames();
    };
    pv();
    f.addEventListener("input", pv);
    f.photo.addEventListener("change", async () => {
      const file = f.photo.files[0]; if (!file) return;
      m.photo = await readImage(file, 900); pv();
    });
    $("#mCancel").onclick = () => { editing = null; slot.innerHTML = ""; };
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      Object.assign(m, {
        name: f.name.value.trim(), year: f.year.value.trim(), mbti: f.mbti.value, focus: +f.focus.value,
        positions: f.positions.value.split("\n").map((s) => s.trim()).filter(Boolean),
      });
      delete m.sample;
      const ms = YB.data.members, i = ms.findIndex((x) => x.id === m.id);
      const isNew = m._new; delete m._new;
      if (i >= 0) ms[i] = m;
      else {
        // สมาชิกใหม่: แทรกตามตัวอักษร (ในโหมด A–Z ลำดับจะถูกเรียงให้อยู่แล้ว)
        const at = ms.findIndex((x) => YB.compareNames(x, m) > 0);
        if (at < 0) ms.push(m); else ms.splice(at, 0, m);
      }
      editing = null;
      await save(isNew ? "เพิ่มสมาชิกแล้ว" : "บันทึกแล้ว");
      drawMembers();
    });
    slot.scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- gallery ---------- */
  function drawGallery() {
    const gs = YB.data.gallery;
    const list = gs.filter((g) => galCat === "all" || g.category === galCat);
    main.innerHTML = `
      <div class="admin-bar"><div><h2>แกลเลอรี</h2><p class="hint">อัปโหลดได้ทีละหลายรูป · เลือกหมวดก่อนอัปโหลด</p></div></div>
      <div class="box"><h3>อัปโหลดรูปใหม่</h3>
        <div class="two"><label class="field">หมวด<select id="upCat">${CATS.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></label>
        <label class="field">รูปภาพ<input type="file" id="upFiles" accept="image/*" multiple /></label></div>
      </div>
      <div class="chips" id="galChips">${[["all","All"], ...CATS].map(([v, l]) => `<button data-c="${v}" class="${v === galCat ? "active" : ""}">${l}</button>`).join("")}</div>
      <div class="a-list">${list.map((g) => `
        <div class="a-item g" data-id="${esc(g.id)}">
          <img src="${esc(g.src)}" alt="" />
          <div class="two" style="gap:8px">
            <input class="cap" value="${esc(g.caption)}" placeholder="คำบรรยายภาพ" style="background:rgba(0,0,0,.4);border:1px solid rgba(217,178,106,.35);color:var(--text);padding:7px 10px;font-family:var(--thai)" />
            <select class="cat" style="background:rgba(0,0,0,.4);border:1px solid rgba(217,178,106,.35);color:var(--text);padding:7px 10px">${CATS.map(([v, l]) => `<option value="${v}" ${v === g.category ? "selected" : ""}>${l}</option>`).join("")}</select>
          </div>
          <div class="a-actions"><button class="del" data-act="del">ลบ</button></div>
        </div>`).join("") || '<p class="hint">ยังไม่มีรูปในหมวดนี้</p>'}</div>`;
    $("#galChips").onclick = (e) => { const b = e.target.closest("button"); if (b) { galCat = b.dataset.c; drawGallery(); } };
    $("#upFiles").onchange = async (e) => {
      const files = [...e.target.files]; if (!files.length) return;
      YB.toast(`กำลังอัปโหลด ${files.length} รูป…`);
      const cat = $("#upCat").value;
      for (const file of files) gs.unshift({ id: uid("g"), src: await readImage(file, 1600, 0.85), caption: file.name.replace(/\.[^.]+$/, ""), category: cat });
      await save(`เพิ่ม ${files.length} รูปแล้ว`); drawGallery();
    };
    const listEl = main.querySelector(".a-list");
    listEl.onchange = async (e) => {
      const it = e.target.closest(".a-item"); if (!it) return;
      const g = gs.find((x) => x.id === it.dataset.id);
      if (e.target.classList.contains("cap")) g.caption = e.target.value;
      if (e.target.classList.contains("cat")) g.category = e.target.value;
      await save();
    };
    listEl.onclick = async (e) => {
      const b = e.target.closest("[data-act=del]"); if (!b) return;
      const i = gs.findIndex((x) => x.id === b.closest(".a-item").dataset.id);
      if (confirm("ลบรูปนี้?")) { gs.splice(i, 1); await save("ลบแล้ว"); drawGallery(); }
    };
  }

  /* ---------- site info ---------- */
  function drawSite() {
    const s = YB.data.site;
    const pf = s.professor = s.professor || {};
    let pfPhoto = pf.photo || "";
    main.innerHTML = `
      <h2>ข้อมูลเว็บ</h2><p class="hint">ข้อความที่แสดงบนหน้าเว็บ</p>
      <form id="sForm">
        <div class="box"><h3>ทั่วไป</h3>
          <div class="two"><label class="field">ชื่อบ้าน<input name="house" value="${esc(s.house)}" /></label>
          <label class="field">ปีการศึกษา<input name="year" value="${esc(s.year)}" /></label></div>
          <div class="two"><label class="field">คำขวัญ (มุมขวาบน)<input name="tagline" value="${esc(s.tagline)}" /></label>
          <label class="field">คำบรรยายใต้หัวข้อ<input name="heroSubtitle" value="${esc(s.heroSubtitle)}" /></label></div>
        </div>
        <div class="box"><h3>หน้า About</h3>
          <label class="field">หัวข้อ<input name="aboutTitle" value="${esc(s.aboutTitle)}" /></label>
          <label class="field">เนื้อหา<textarea name="aboutText" rows="6">${esc(s.aboutText)}</textarea><small>ขึ้นบรรทัดใหม่ = ย่อหน้าใหม่</small></label>
        </div>
        <div class="box"><h3>ศาสตราจารย์ประจำบ้าน (หน้า About)</h3>
          <div style="display:grid;grid-template-columns:120px 1fr;gap:18px;align-items:start">
            <img id="pfPrev" src="${esc(pf.photo || "assets/badge.png")}" alt="" style="width:120px;aspect-ratio:3/4;object-fit:cover;object-position:50% ${pf.focus ?? 12}%;border:2px solid var(--gold);box-shadow:0 0 0 3px var(--crimson)" />
            <div>
              <div class="two"><label class="field">ชื่อ<input name="pfName" value="${esc(pf.name)}" /></label>
              <label class="field">ตำแหน่ง<input name="pfPosition" value="${esc(pf.position)}" /></label></div>
              <label class="field">คำโปรย (เหนือชื่อ)<input name="pfTitle" value="${esc(pf.title)}" /></label>
              <label class="field">ประวัติ / ข้อความสั้น ๆ<textarea name="pfBio" rows="3">${esc(pf.bio)}</textarea></label>
              <div class="two"><label class="field">รูป<input type="file" name="pfPhoto" accept="image/*" /></label>
              <label class="field">ตำแหน่งรูป (ขึ้น/ลง)<input type="range" name="pfFocus" min="0" max="100" value="${pf.focus ?? 12}" /></label></div>
              <small style="color:var(--muted);font-family:var(--thai)">เว้นชื่อว่างไว้ = ซ่อนส่วนนี้</small>
            </div>
          </div>
        </div>
        <div class="form-actions" style="max-width:720px"><button class="btn-gold">บันทึก</button></div>
      </form>`;
    $("#sForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      ["house", "year", "tagline", "heroSubtitle", "aboutTitle", "aboutText"].forEach((k) => (s[k] = f[k].value.trim()));
      Object.assign(pf, { name: f.pfName.value.trim(), position: f.pfPosition.value.trim(), title: f.pfTitle.value.trim(),
        bio: f.pfBio.value.trim(), focus: +f.pfFocus.value, photo: pfPhoto });
      await save();
    };
    const sf = $("#sForm");
    sf.pfFocus.oninput = () => ($("#pfPrev").style.objectPosition = `50% ${sf.pfFocus.value}%`);
    sf.pfPhoto.onchange = async () => {
      const file = sf.pfPhoto.files[0]; if (!file) return;
      pfPhoto = await readImage(file, 900); $("#pfPrev").src = pfPhoto;
    };
  }

  /* ---------- settings ---------- */
  function drawSettings() {
    main.innerHTML = `
      <h2>ตั้งค่า / สำรองข้อมูล</h2>
      <p class="hint">${REMOTE
        ? 'ข้อมูลเก็บอยู่บน Supabase — ทุกคนที่เปิดเว็บเห็นข้อมูลเดียวกัน · ล็อคอินอยู่ในชื่อ <b id="whoami"></b>'
        : 'ข้อมูลทั้งหมดเก็บอยู่ในเบราว์เซอร์เครื่องนี้ (ยังไม่ได้เชื่อม Supabase) — ควรกด "ส่งออก" เก็บไว้เป็นไฟล์เสมอ'}</p>
      <form class="box" id="pwForm"><h3>${REMOTE ? "เปลี่ยนรหัสผ่าน" : "เปลี่ยนชื่อผู้ใช้ / รหัสผ่าน"}</h3>
        ${REMOTE ? "" : '<label class="field">ชื่อผู้ใช้ใหม่<input name="u" required /></label>'}
        <div class="two"><label class="field">รหัสผ่านใหม่<input name="p1" type="password" minlength="${REMOTE ? 8 : 6}" required /></label>
        <label class="field">ยืนยันรหัสผ่าน<input name="p2" type="password" required /></label></div>
        <div class="form-actions"><button class="btn-gold">เปลี่ยนรหัสผ่าน</button></div>
      </form>
      ${REMOTE ? `<div class="box" id="migrateBox"><h3>ย้ายข้อมูลเก่าขึ้น Supabase</h3>
        <p class="hint" id="migrateHint" style="margin:0 0 12px">กำลังตรวจข้อมูลในเบราว์เซอร์เครื่องนี้…</p>
        <button class="btn-gold" id="migrate" hidden>ย้ายข้อมูลจากเครื่องนี้ขึ้นเว็บ</button></div>` : ""}
      <div class="box"><h3>สำรองข้อมูล</h3>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn-gold" id="exp">ส่งออกเป็นไฟล์ (.json)</button>
          <label class="btn-ghost" style="cursor:pointer">นำเข้าจากไฟล์<input type="file" id="imp" accept="application/json" hidden /></label>
          <button class="btn-ghost btn-danger" id="rst">คืนค่าเริ่มต้นทั้งหมด</button>
        </div>
      </div>`;
    YBStore.currentUser().then((u) => {
      if ($("#whoami")) $("#whoami").textContent = u;
      if ($("#pwForm").u) $("#pwForm").u.value = u;
    });
    $("#pwForm").onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.p1.value !== f.p2.value) return YB.toast("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      try {
        if (REMOTE) await YBStore.changePassword(f.p1.value);
        else await YBStore.changeCredentials(f.u.value.trim(), f.p1.value);
        f.p1.value = f.p2.value = ""; YB.toast("เปลี่ยนรหัสผ่านแล้ว");
      } catch (err) { YB.toast("เปลี่ยนรหัสผ่านไม่สำเร็จ: " + err.message); }
    };
    if (REMOTE) {
      YBStore.loadLocalData().then((local) => {
        const hint = $("#migrateHint"), btn = $("#migrate");
        if (!hint) return;
        if (!local) { hint.textContent = "ไม่พบข้อมูลเก่าในเบราว์เซอร์เครื่องนี้"; return; }
        const real = local.members.filter((m) => !m.sample).length;
        hint.textContent = `พบข้อมูลที่เคยกรอกไว้ในเครื่องนี้: สมาชิก ${real} คน, รูปในแกลเลอรี ${local.gallery.length} รูป — กดปุ่มเพื่ออัปโหลดขึ้น Supabase (จะแทนที่ข้อมูลบนเว็บตอนนี้ทั้งหมด)`;
        btn.hidden = false;
        btn.onclick = async () => {
          if (!confirm("แทนที่ข้อมูลบนเว็บด้วยข้อมูลจากเครื่องนี้?")) return;
          const prev = YB.data;
          YB.data = local;
          btn.disabled = true;
          const ok = await save("ย้ายข้อมูลขึ้น Supabase เรียบร้อย");
          btn.disabled = false;
          if (!ok) YB.data = prev;
        };
      });
    }
    $("#exp").onclick = () => {
      const blob = new Blob([JSON.stringify(YB.data, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `yearbook-${YB.data.site.year}-backup.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $("#imp").onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        const d = JSON.parse(await file.text());
        if (!d.site || !Array.isArray(d.members) || !Array.isArray(d.gallery)) throw new Error("รูปแบบไฟล์ไม่ถูกต้อง");
        const prev = YB.data;
        YB.data = d;
        if (!(await save("นำเข้าข้อมูลแล้ว"))) YB.data = prev;
      } catch (err) { YB.toast("นำเข้าไม่สำเร็จ: " + err.message); }
    };
    $("#rst").onclick = async () => {
      if (!confirm("ลบข้อมูลที่แก้ไขทั้งหมดและกลับไปใช้ค่าเริ่มต้น? (ย้อนกลับไม่ได้ ถ้าไม่ได้ส่งออกไว้)")) return;
      try { await YBStore.reset(); YB.data = YBStore.defaults(); YB.render(); YB.toast("คืนค่าเริ่มต้นแล้ว"); }
      catch (err) { YB.toast("คืนค่าไม่สำเร็จ: " + err.message); }
    };
  }

  window.YBAdmin = { open };
})();

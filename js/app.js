/* ===== Gryffindor Yearbook — หน้าเว็บหลัก ===== */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const PAGES = ["home", "about", "members", "gallery"];
  const PER_PAGE = 9;
  const App = (window.YB = { data: null, render: null, esc, toast });
  let galleryCat = "all", galleryPage = 1, lbList = [], lbIndex = 0;

  /* ---------- Router ---------- */
  function route() {
    let h = location.hash.slice(1) || "home";
    if (h === "home-intro") { $("#home-intro").scrollIntoView({ behavior: "smooth" }); return; }
    if (h === "admin") { history.replaceState(null, "", "#home"); window.YBAdmin && YBAdmin.open(); h = "home"; }
    if (!PAGES.includes(h)) h = "home";
    document.body.dataset.page = h;
    $$(".page").forEach((p) => p.classList.toggle("active", p.id === "page-" + h));
    $$("[data-link]").forEach((a) => a.classList.toggle("active", a.dataset.link === h));
    document.body.classList.remove("menu-open");
    hideSpot();
    window.scrollTo({ top: 0 });
    if (h === "members" && document.body.dataset.prev !== "members") App.closeBook();
    document.body.dataset.prev = h;
    if (h === "members") layoutBook();
  }
  window.addEventListener("hashchange", route);
  $("#burger").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  $("#heroScroll").addEventListener("click", (e) => { e.preventDefault(); $("#home-intro").scrollIntoView({ behavior: "smooth" }); });

  /* ---------- Render ---------- */
  function render() {
    const d = App.data, s = d.site;
    $$("[data-bind]").forEach((el) => { const v = s[el.dataset.bind]; if (v != null) el.textContent = v; });
    document.title = `${s.house} Yearbook ${s.year}`;
    $("#aboutText").innerHTML = String(s.aboutText || "").split(/\n+/).map((p) => `<p>${esc(p)}</p>`).join("");
    $("#statMembers").textContent = d.members.filter((m) => !m.sample).length;
    $("#statPhotos").textContent = d.gallery.length;
    $$(".ornament").forEach((o) => { if (!o.children.length) o.innerHTML = CREST(); });
    const pr = s.professor;
    $("#headHouse").hidden = !(pr && pr.name);
    if (pr && pr.name) {
      $("#profCard").innerHTML = `
        <div class="p2-photo">${photoHTML(pr, pr.focus ?? 12)}</div>
        <img class="p2-frame" src="assets/prof-frame.webp" alt="" draggable="false" />
        <div class="prof-info p2-info">
          ${pr.title ? `<p class="prof-kicker">${esc(pr.title)}</p>` : ""}
          <h3 class="prof-name"><span>${esc(pr.name)}</span></h3>
          <div class="rule sm"><i></i></div>
          <dl>
            ${pr.position ? `<div><dt>Position</dt><dd>${esc(pr.position)}</dd></div>` : ""}
            <div><dt>Head of House</dt><dd>${esc(pr.house || s.house)}</dd></div>
          </dl>
          ${pr.bio ? `<p class="prof-bio">${esc(pr.bio)}</p>` : ""}
        </div>`;
    }
    renderMembers();
    renderGallery();
    requestAnimationFrame(fitProfName);
  }
  /* ชื่อศาสตราจารย์อยู่บรรทัดเดียวเสมอ — ถ้ายาวเกินให้ย่อขนาดตัวอักษรลง */
  function fitProfName() {
    const sp = $(".prof-name span"); if (!sp || !sp.offsetParent) return;
    sp.style.fontSize = "";
    let fs = parseFloat(getComputedStyle(sp).fontSize);
    while (sp.scrollWidth > sp.parentElement.clientWidth && fs > 10) sp.style.fontSize = (fs -= 0.5) + "px";
  }
  window.addEventListener("resize", () => requestAnimationFrame(fitProfName));
  window.addEventListener("hashchange", () => setTimeout(fitProfName, 30));
  App.render = render;

  /* ---------- Members ---------- */
  /* ลายใบลอเรล (SVG วาดเอง) */
  const LEAVES = Array.from({ length: 6 }, (_, i) => {
    const x = 14 + i * 13, y = 22 - i * 2.2;
    return `<ellipse cx="${x}" cy="${y - 5}" rx="6.5" ry="2.6" transform="rotate(-38 ${x} ${y - 5})"/>
            <ellipse cx="${x + 4}" cy="${y + 4}" rx="6.5" ry="2.6" transform="rotate(32 ${x + 4} ${y + 4})"/>`;
  }).join("");
  const LAUREL = `<svg class="laurel" viewBox="0 0 100 36" aria-hidden="true">
    <path d="M4 26 Q50 22 96 6" fill="none" stroke="url(#lg)" stroke-width="2" stroke-linecap="round"/><g fill="url(#lg)">${LEAVES}</g>
    <ellipse cx="96" cy="5" rx="5" ry="2.4" transform="rotate(-20 96 5)" fill="url(#lg)"/></svg>`;
  const CREST = (cls = "") => `<div class="crest ${cls}" aria-hidden="true">${LAUREL}<img src="assets/badge.png" alt="" />${LAUREL}</div>`;
  App.CREST = CREST;
  function photoHTML(m, focus) {
    return m.photo
      ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" draggable="false" style="object-position:50% ${focus}%" />`
      : `<div class="ph"></div>`;
  }
  /* การ์ดสมาชิกหนึ่งใบบนหน้ากระดาษ (แอดมินใช้ตัวเดียวกันเป็นพรีวิว) */
  function cardHTML(m, opts = {}) {
    const pos = (m.positions || []).filter(Boolean)[0] || "";
    return `
    <article class="ycard" ${opts.static ? "" : `tabindex="0" data-id="${esc(m.id)}"`}>
      <div class="ycard-photo">
        <div class="ycard-img">${photoHTML(m, m.focus ?? 18)}</div>
        <img class="ycard-frame" src="assets/member-frame.webp" alt="" draggable="false" />
      </div>
      <h3 class="ycard-name">${esc(m.name)}</h3>
      ${opts.static ? `<p class="ycard-pos">${esc(pos || "—")}</p>` : ""}
    </article>`;
  }
  App.cardHTML = cardHTML;
  App.fitNames = () => {};
  /* ลำดับสมาชิก: "az" = เรียงชื่อ A-Z อัตโนมัติ, "manual" = ตามที่แอดมินจัดเอง */
  const byName = new Intl.Collator(["en", "th"], { sensitivity: "base", numeric: true });
  App.compareNames = (a, b) => byName.compare((a.name || "").trim(), (b.name || "").trim());
  App.orderedMembers = () => {
    const ms = App.data.members;
    return App.data.site.memberSort === "manual" ? ms.slice() : ms.slice().sort(App.compareNames);
  };

  /* ================= หนังสือรุ่น (Members) =================
     สมาชิกถูกแบ่งเป็นหน้า ๆ ตามขนาดจอ — ไม่ต้องเลื่อนหน้าจอ ใช้การพลิกหน้าแทน */
  const book = $("#book"), pageL = $("#pageL"), pageR = $("#pageR");
  /* ถ้าเครื่องตั้งค่าลดแอนิเมชันไว้ จะใช้การเฟดสั้น ๆ แทนการพลิกหน้า */
  const reduceMotion = () => document.documentElement.dataset.motion !== "full" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const RATIO = 1.5;      // สัดส่วนสูง/กว้างของรูป (ตามกรอบ 1024×1536)
  const TEXT_H = 42;      // พื้นที่ชื่อใต้รูป
  let closed = true;   // หนังสือปิดอยู่ (เห็นแค่ปกหน้า) จนกว่าจะเปิด
  let pages = [], cur = 0, spread = true, fit = { n: 4 }, flipping = false, list = [], query = "";
  const initial = (m) => ((m.name || "").trim()[0] || "#").toUpperCase();

  /* หน้าละ 9 คน: ตาราง 3 × 3 ช่องเท่ากันทุกหน้า (การ์ดอยู่ตำแหน่งเดิมทุกหน้า) */
  const COLS = 3, ROWS = 3;
  function fitGrid(W, H) {
    const gx = Math.max(8, Math.min(24, W * 0.05)), gy = Math.max(6, Math.min(16, H * 0.025));
    const w = Math.max(40, Math.min((W - gx * (COLS - 1)) / COLS, ((H - gy * (ROWS - 1)) / ROWS - TEXT_H) / RATIO, 230));
    return { r: ROWS, c: COLS, n: COLS * ROWS, w, gx, gy, rh: w * RATIO + TEXT_H };
  }

  function layoutBook() {
    if (document.body.dataset.page !== "members" || !App.data) return;
    const stage = $("#bookStage");
    spread = innerWidth >= 760;
    const side = spread ? 2 * (52 + 58) : 2 * 10;   // ลูกศร + แถบตัวอักษร
    const W = stage.clientWidth - side, H = stage.clientHeight - 30;
    const ratio = spread ? 1.44 : Math.max(0.56, Math.min(0.74, W / H));
    const bw = Math.max(200, Math.min(W, H * ratio)), bh = bw / ratio;
    const pw = spread ? bw / 2 : bw;
    const px = Math.max(16, pw * 0.075), pt = Math.max(34, bh * 0.085), pb = Math.max(30, bh * 0.07);
    fit = fitGrid(pw - px * 2, bh - pt - pb);
    book.classList.toggle("single", !spread);
    Object.assign(book.style, { width: bw + "px", height: bh + "px" });
    const vars = { "--px": px, "--pt": pt, "--pb": pb, "--cw": fit.w, "--gx": fit.gx, "--gy": fit.gy, "--bh": bh, "--rh": fit.rh };
    for (const k in vars) book.style.setProperty(k, vars[k] + "px");
    book.style.setProperty("--cols", fit.c);
    buildPages(true);
  }

  /* แบ่งสมาชิกลงหน้า — keep=true จะพยายามอยู่หน้าที่มีคนเดิมอยู่ */
  function buildPages(keep) {
    const anchor = keep && pages[cur] && pages[cur].list ? pages[cur].list[0] : null;
    query = ($("#memberSearch").value || "").trim().toLowerCase();
    list = App.orderedMembers().filter((m) =>
      !query || [m.name, m.mbti, m.year, ...(m.positions || [])].join(" ").toLowerCase().includes(query));
    pages = [];
    if (!query) pages.push({ type: "title" });
    for (let i = 0; i < list.length; i += fit.n) pages.push({ type: "members", list: list.slice(i, i + fit.n) });
    if (!list.length) pages.push({ type: "empty" });
    if (spread && pages.length % 2) pages.push({ type: "end" });
    pages.forEach((p, i) => (p.no = i + 1));
    let to = 0;
    if (anchor) { const i = pages.findIndex((p) => p.list && p.list.includes(anchor)); if (i >= 0) to = i; }
    else if (keep) to = cur;
    cur = Math.max(0, Math.min(pages.length - 1, spread ? to - (to % 2) : to));
    renderTabs();
    show();
  }

  function pageHTML(p, side) {
    if (!p) return "";
    const s = App.data.site;
    const folio = `<footer class="pg-folio">${p.no}</footer>`;
    if (p.type === "title") {
      return `<div class="pg pg-title">
        ${CREST("pg-crest")}
        <p class="pt-kicker">${esc(s.house)} House</p>
        <h2 class="pt-title">Members</h2>
        <div class="pt-rule"><i></i></div>
        <p class="pt-year">Yearbook ${esc(s.year)}</p>
        <p class="pt-motto">${esc(s.tagline || "")}</p>
        <p class="pt-hint">พลิกหน้าถัดไป <span>›</span></p>
        ${folio}</div>`;
    }
    if (p.type === "end") {
      return `<div class="pg pg-end">
        <img class="pe-badge" src="assets/badge.png" alt="" />
        <p class="pe-year">${esc(s.year)}</p>
        ${folio}</div>`;
    }
    if (p.type === "empty") {
      return `<div class="pg pg-end"><p class="pe-note">ไม่พบสมาชิกที่ค้นหา</p>${folio}</div>`;
    }
    const a = initial(p.list[0]), z = initial(p.list[p.list.length - 1]);
    const range = App.data.site.memberSort === "manual" ? "" : (a === z ? a : `${a} – ${z}`);
    const label = side === "right" ? `Yearbook ${esc(s.year)}` : `${esc(s.house)} House`;
    return `<div class="pg">
      <header class="pg-head ${side}"><span>${label}</span><span class="pg-range">${range}</span></header>
      <div class="pg-grid">${p.list.map((m) => cardHTML(m)).join("")}</div>
      ${folio}</div>`;
  }
  const sheet = (p, side, extra = "") => `<div class="sheet ${side} ${extra}">${pageHTML(p, side)}</div>`;

  /* ปกหน้า: สีแดงเลือดหมู เขียนแค่ YEARBOOK ปี */
  const coverHTML = () => `<div class="cv">
      <i class="cv-corner tl"></i><i class="cv-corner tr"></i><i class="cv-corner bl"></i><i class="cv-corner br"></i>
      <div class="cv-mid">
        <span class="cv-orn"></span>
        <h2 class="cv-title">Yearbook<span>${esc(App.data.site.year)}</span></h2>
        <span class="cv-orn"></span>
      </div></div>`;

  function show() { renderBook(); ui(); }
  function renderBook() {
    book.classList.toggle("closed", closed);
    $("#front").innerHTML = closed ? `<div class="sheet right cover-face">${coverHTML()}</div>` : "";
    if (closed) { pageL.innerHTML = pageR.innerHTML = ""; return; }
    pageL.innerHTML = pageHTML(pages[cur], spread ? "left" : "right");
    pageR.innerHTML = spread ? pageHTML(pages[cur + 1], "right") : "";
  }
  function ui() {
    if (closed) {
      $("#bookCount").textContent = "Cover";
      $("#bookProgress i").style.width = "0%";
      $("#bookPrev").disabled = true;
      $("#bookNext").disabled = false;
      $$("#bookTabs button").forEach((b) => b.classList.remove("on"));
      return;
    }
    const last = spread ? Math.min(pages.length, cur + 2) : cur + 1;
    $("#bookCount").textContent = query
      ? `พบ ${list.length} คน · หน้า ${cur + 1}${last > cur + 1 ? "–" + last : ""} / ${pages.length}`
      : `Page ${cur + 1}${last > cur + 1 ? "–" + last : ""} of ${pages.length}`;
    $("#bookProgress i").style.width = (last / pages.length) * 100 + "%";
    $("#bookPrev").disabled = false;
    $("#bookNext").disabled = last >= pages.length;
    const shown = new Set(pages.slice(cur, last).flatMap((p) => (p.list || []).map(initial)));
    $$("#bookTabs button").forEach((b) => b.classList.toggle("on", shown.has(b.dataset.l)));
  }

  /* แถบตัวอักษร A–Z ที่ขอบหนังสือ (เฉพาะตอนเรียงตามชื่อ) */
  function renderTabs() {
    const tabs = $("#bookTabs");
    if (query || App.data.site.memberSort === "manual" || !spread) { tabs.innerHTML = ""; return; }
    const seen = new Map();
    pages.forEach((p, i) => (p.list || []).forEach((m) => { const l = initial(m); if (!seen.has(l)) seen.set(l, i); }));
    tabs.innerHTML = [...seen].map(([l, i]) => `<button data-l="${esc(l)}" data-p="${i}" title="${esc(l)}">${esc(l)}</button>`).join("");
  }
  $("#bookTabs").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]"); if (!b) return;
    if (closed) { closed = false; cur = 0; show(); }
    goTo(+b.dataset.p);
  });

  /* พลิกหน้า: dir = 1 ไปข้างหน้า, -1 ย้อนกลับ */
  function go(dir) {
    if (closed) { if (dir > 0) toggleCover(true); else nudge(dir); return; }
    if (dir < 0 && cur === 0) { toggleCover(false); return; }
    goTo(cur + dir * (spread ? 2 : 1), dir);
  }
  /* รอให้แผ่นที่พลิกหมุนจบ (ใช้ promise ของแอนิเมชัน — เชื่อถือได้กว่า event) */
  function whenDone(leaf, fn) {
    const a = leaf.getAnimations()[0];
    (a ? a.finished : Promise.resolve()).catch(() => {}).then(fn);
  }
  /* เปิด/ปิดปกหนังสือ: ปก (ทั้งแผ่นหนัง) หมุนรอบสันไปทางซ้าย ด้านในปกคือหน้าแรก
     ระหว่างหมุนจะซ่อนแผ่นหนังฝั่งซ้ายไว้ ให้มันมาพร้อมกับปกที่พลิกมา */
  function toggleCover(open) {
    if (flipping) return;
    hideSpot();
    if (reduceMotion()) { closed = !open; if (open) cur = 0; show(); return; }
    flipping = true;
    const leaf = document.createElement("div");
    leaf.className = `leaf fwd cover-leaf${open ? "" : " rev"}${spread ? "" : " solo"}`;
    const inner = spread ? `<div class="sheet left">${pageHTML(pages[0], "left")}</div>` : "";
    leaf.innerHTML = `<div class="sheet right cover-face face front">${coverHTML()}</div>` +
      `<div class="sheet left cover-face cover-rear face rear">${inner}</div>`;
    if (open) { cur = 0; closed = false; show(); }
    if (spread) { book.classList.add("opening"); pageL.style.visibility = "hidden"; }
    book.appendChild(leaf);
    whenDone(leaf, () => {
      if (!open) { closed = true; show(); }
      book.classList.remove("opening");
      pageL.style.visibility = "";
      leaf.remove(); flipping = false;
    });
  }
  function goTo(target, dir) {
    if (spread) target -= target % 2;
    if (flipping || target === cur) return;
    if (target < 0 || target >= pages.length) { nudge(dir); return; }
    dir = dir || Math.sign(target - cur);
    hideSpot();
    if (reduceMotion()) {
      cur = target; show();
      [pageL, pageR].forEach((el) => { el.classList.remove("fade"); void el.offsetWidth; el.classList.add("fade"); });
      return;
    }
    flipping = true;
    const leaf = document.createElement("div");
    leaf.className = `leaf ${dir > 0 ? "fwd" : "back"}${spread ? "" : " solo"}`;
    if (spread) {
      if (dir > 0) {
        leaf.innerHTML = sheet(pages[cur + 1], "right", "face front") + sheet(pages[target], "left", "face rear");
        pageR.innerHTML = pageHTML(pages[target + 1], "right");
      } else {
        leaf.innerHTML = sheet(pages[cur], "left", "face front") + sheet(pages[target + 1], "right", "face rear");
        pageL.innerHTML = pageHTML(pages[target], "left");
      }
    } else if (dir > 0) {
      leaf.innerHTML = sheet(pages[cur], "right", "face front") + sheet(null, "left", "face rear");
      pageL.innerHTML = pageHTML(pages[target], "right");
    } else {
      leaf.innerHTML = sheet(pages[target], "right", "face front") + sheet(null, "left", "face rear");
    }
    book.appendChild(leaf);
    whenDone(leaf, () => {
      // ย้ายหน้าที่พลิกมาวางลงไปเลย ไม่สร้างใหม่ (ไม่กระพริบ)
      const face = leaf.querySelector(spread ? ".face.rear" : ".face.front");
      if (spread) (dir > 0 ? pageL : pageR).replaceChildren(face.firstElementChild);
      else if (dir < 0) pageL.replaceChildren(face.firstElementChild);
      cur = target; ui(); leaf.remove(); flipping = false;
    });
  }
  function nudge(dir) {
    book.classList.remove("nudge-l", "nudge-r"); void book.offsetWidth;
    book.classList.add(dir < 0 ? "nudge-l" : "nudge-r");
  }
  book.addEventListener("animationend", (e) => { if (e.target === book) book.classList.remove("nudge-l", "nudge-r"); });
  $("#bookPrev").addEventListener("click", () => go(-1));
  $("#bookNext").addEventListener("click", () => go(1));
  book.addEventListener("click", (e) => { if (e.target.closest(".pt-hint, #front")) go(1); });
  document.addEventListener("keydown", (e) => {
    if (document.body.dataset.page !== "members" || !$("#lightbox").hidden || !$("#admin").hidden) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
    if (e.key === "Escape") hideSpot();
  });
  /* หมุนล้อเมาส์ = พลิกหน้า */
  let wheelAcc = 0, wheelLock = 0;
  $("#page-members").addEventListener("wheel", (e) => {
    e.preventDefault();
    if (Date.now() < wheelLock) return;
    wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(wheelAcc) > 60) { go(Math.sign(wheelAcc)); wheelAcc = 0; wheelLock = Date.now() + 700; }
  }, { passive: false });
  /* ปัดซ้าย/ขวาบนจอสัมผัส */
  let tx = null, ty = null;
  book.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  book.addEventListener("touchend", (e) => {
    if (tx == null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { suppressTap = Date.now() + 400; go(dx < 0 ? 1 : -1); }
    tx = null;
  }, { passive: true });
  let suppressTap = 0;
  $("#memberSearch").addEventListener("input", () => { closed = false; cur = 0; pages = []; buildPages(false); });
  App.closeBook = () => { closed = true; cur = 0; };
  let rz;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { hideSpot(); layoutBook(); }, 120); });
  App.layoutBook = layoutBook;
  function renderMembers() { layoutBook(); }

  /* ================= การ์ดขยาย (peek) =================
     ชี้เมาส์ที่รูป → การ์ดประวัติขยายออกมาจากตำแหน่งรูปนั้น (แบบเดิม) */
  const peek = $("#peek");
  let peekFor = null, hideTimer = null, showTimer = null, swapTimer = null, pending = null;
  const SWAP_MS = 240;
  function peekHTML(m) {
    const rows = [["ชื่อ", m.name], ["ปีการศึกษา", m.year], ["MBTI", m.mbti]].filter((r) => r[1]);
    const pos = (m.positions || []).filter(Boolean);
    return `
      <div class="peek-inner">
        <div class="peek-photo"><div class="pp-frame">${photoHTML(m, m.focus ?? 18)}</div>
          <div class="pp-ribbon">${esc(m.name)}</div></div>
        <div class="peek-info">
          <img class="peek-badge" src="assets/badge.png" alt="" />
          <h4>ประวัติ</h4>
          <div class="rule sm"><i></i></div>
          <dl>${rows.map((r) => `<div><dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd></div>`).join("")}</dl>
          ${pos.length ? `<h4>ตำแหน่งและหน้าที่</h4><div class="rule sm"><i></i></div>
          <ul>${pos.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
        </div>
      </div>`;
  }
  function place(card) {
    const r = card.getBoundingClientRect();
    const pw = peek.offsetWidth || 640, ph = peek.offsetHeight || 420;
    let x = r.left + r.width / 2 - pw / 2, y = r.top + r.height / 2 - ph / 2;
    x = Math.max(12, Math.min(innerWidth - pw - 12, x));
    y = Math.max(12, Math.min(innerHeight - ph - 12, y));
    peek.style.left = x + "px";
    peek.style.top = y + "px";
    peek.style.setProperty("--ox", r.left + r.width / 2 - x + "px");
    peek.style.setProperty("--oy", r.top + r.height / 2 - y + "px");
  }
  function openFor(card) {
    const m = App.data.members.find((x) => x.id === card.dataset.id);
    if (!m || flipping) return;
    peek.innerHTML = peekHTML(m);
    peekFor = card;
    place(card);
    card.classList.add("lifted");
    peek.getBoundingClientRect(); // ให้เบราว์เซอร์รับตำแหน่งก่อนเริ่มแอนิเมชัน
    peek.classList.add("show");
  }
  function showPeek(card, instant) {
    clearTimeout(hideTimer);
    if (pending === card || (peekFor === card && peek.classList.contains("show"))) return;
    clearTimeout(showTimer); clearTimeout(swapTimer);
    pending = card;
    showTimer = setTimeout(() => {
      if (peekFor && peekFor !== card && peek.classList.contains("show")) {
        closePeek();
        swapTimer = setTimeout(() => { pending = null; openFor(card); }, SWAP_MS);
      } else { pending = null; openFor(card); }
    }, instant ? 0 : 60);
  }
  function closePeek() {
    peek.classList.remove("show");
    if (peekFor) peekFor.classList.remove("lifted");
  }
  function hideSpot() {
    clearTimeout(showTimer); clearTimeout(swapTimer); clearTimeout(hideTimer); pending = null;
    closePeek();
    peekFor = null;
  }
  App.hideSpot = hideSpot;
  const pagesEl = $("#book");
  const leaveSoon = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hideSpot, 160); };
  const isMouse = (e) => e.pointerType === "mouse" || e.pointerType === "pen";
  const cardAt = (e) => e.target.closest(".sheet:not(.face) .ycard[data-id]");
  /* เมาส์: แค่ชี้ก็ขึ้น / จอสัมผัส: แตะเพื่อเปิด-ปิด */
  pagesEl.addEventListener("pointerover", (e) => { if (isMouse(e)) { const c = cardAt(e); if (c) showPeek(c); } });
  pagesEl.addEventListener("pointerout", (e) => {
    if (!isMouse(e)) return;
    const c = e.target.closest(".ycard[data-id]");
    if (c && !c.contains(e.relatedTarget) && !peek.contains(e.relatedTarget)) {
      if (pending === c) { clearTimeout(showTimer); pending = null; }
      leaveSoon();
    }
  });
  peek.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  peek.addEventListener("pointerleave", (e) => {
    const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(".ycard") : null;
    if (to !== peekFor) leaveSoon();
  });
  let lastPointer = "mouse";
  pagesEl.addEventListener("pointerdown", (e) => { lastPointer = e.pointerType; });
  pagesEl.addEventListener("click", (e) => {
    if (Date.now() < suppressTap) return;
    const c = cardAt(e);
    if (!c) return;
    e.stopPropagation();
    if (peekFor === c && lastPointer === "touch") hideSpot(); else showPeek(c, true);
  });
  pagesEl.addEventListener("focusin", (e) => { const c = e.target.closest(".ycard[data-id]"); if (c) showPeek(c); });
  pagesEl.addEventListener("focusout", leaveSoon);
  document.addEventListener("click", (e) => { if (peekFor && !e.target.closest(".ycard[data-id]") && !peek.contains(e.target)) hideSpot(); });

  /* ---------- Gallery ---------- */
  function renderGallery() {
    const all = App.data.gallery.filter((g) => galleryCat === "all" || g.category === galleryCat);
    const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
    galleryPage = Math.min(galleryPage, pages);
    const slice = all.slice((galleryPage - 1) * PER_PAGE, galleryPage * PER_PAGE);
    lbList = all;
    const filler = Math.max(0, PER_PAGE - slice.length);
    $("#photos").innerHTML =
      slice.map((g, i) => `
        <figure class="photo" data-i="${(galleryPage - 1) * PER_PAGE + i}" tabindex="0">
          <div class="photo-in"><img src="${esc(g.src)}" alt="${esc(g.caption)}" loading="lazy" />
            ${g.caption ? `<figcaption>${esc(g.caption)}</figcaption>` : ""}</div>
          <img class="photo-badge" src="assets/badge.png" alt="" />
        </figure>`).join("") +
      Array.from({ length: filler }, () => `
        <figure class="photo empty"><div class="photo-in"><div class="ph"></div></div>
          <img class="photo-badge" src="assets/badge.png" alt="" /></figure>`).join("");
    const btn = (n, label = n, cls = "") => `<button class="${cls}${n === galleryPage ? " active" : ""}" data-p="${n}">${label}</button>`;
    let ph = "";
    if (pages > 1) {
      if (galleryPage > 1) ph += btn(galleryPage - 1, "‹", "arrow ");
      for (let i = 1; i <= pages; i++) ph += btn(i);
      if (galleryPage < pages) ph += btn(galleryPage + 1, "›", "arrow ");
    }
    $("#pager").innerHTML = ph;
  }
  $("#galleryTabs").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    galleryCat = b.dataset.cat; galleryPage = 1;
    $$("#galleryTabs button").forEach((x) => x.classList.toggle("active", x === b));
    renderGallery();
  });
  $("#pager").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-p]"); if (!b) return;
    galleryPage = +b.dataset.p; renderGallery();
    $("#galleryTabs").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#photos").addEventListener("click", (e) => {
    const f = e.target.closest(".photo:not(.empty)"); if (f) openLB(+f.dataset.i);
  });

  /* ---------- Lightbox ---------- */
  const lb = $("#lightbox");
  function openLB(i) {
    if (!lbList.length) return;
    lbIndex = (i + lbList.length) % lbList.length;
    const g = lbList[lbIndex];
    $("img", lb).src = g.src;
    $("figcaption", lb).textContent = g.caption || "";
    lb.hidden = false;
  }
  lb.addEventListener("click", (e) => {
    if (e.target.closest(".prev")) openLB(lbIndex - 1);
    else if (e.target.closest(".next")) openLB(lbIndex + 1);
    else if (e.target === lb || e.target.closest(".lb-close")) lb.hidden = true;
  });
  document.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") lb.hidden = true;
    if (e.key === "ArrowLeft") openLB(lbIndex - 1);
    if (e.key === "ArrowRight") openLB(lbIndex + 1);
  });

  /* ---------- Toast ---------- */
  let tt;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 2400);
  }

  /* ---------- Embers ---------- */
  (function embers() {
    const cv = $("#embers"), ctx = cv.getContext("2d");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let W, H, parts = [];
    const resize = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
    resize(); addEventListener("resize", resize);
    const spawn = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: Math.random() * 1.6 + 0.4,
      vy: Math.random() * 0.45 + 0.15, vx: (Math.random() - 0.5) * 0.25, a: Math.random() * 0.6 + 0.2, t: Math.random() * 6.28 });
    for (let i = 0; i < 46; i++) parts.push(spawn(true));
    (function tick() {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.y -= p.vy; p.t += 0.02; p.x += p.vx + Math.sin(p.t) * 0.2;
        if (p.y < -10) Object.assign(p, spawn(false));
        const fl = p.a * (0.6 + 0.4 * Math.sin(p.t * 3));
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28);
        ctx.fillStyle = `rgba(255,${180 + (p.r * 30) | 0},110,${fl})`;
        ctx.shadowColor = "rgba(255,170,80,.9)"; ctx.shadowBlur = 8; ctx.fill();
      }
      requestAnimationFrame(tick);
    })();
  })();

  /* ---------- Boot ---------- */
  YBStore.load()
    .catch((e) => { console.error(e); App.loadFailed = true; toast("โหลดข้อมูลจากเซิร์ฟเวอร์ไม่สำเร็จ — แสดงข้อมูลเริ่มต้นแทน"); return YBStore.defaults(); })
    .then((d) => { App.data = d; render(); route(); document.body.classList.add("ready"); });
})();

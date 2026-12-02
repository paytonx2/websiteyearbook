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
    hidePeek();
    window.scrollTo({ top: 0 });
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
  const ICON_USER = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-5 0-9 2.5-9 6v2h18v-2c0-3.5-4-6-9-6Z"/></svg>`;
  const ICON_WAND = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 19.6 14.6 8l1.4 1.4L4.4 21 3 19.6ZM17 2l.9 2.1L20 5l-2.1.9L17 8l-.9-2.1L14 5l2.1-.9L17 2Zm4 6 .5 1.1 1.1.5-1.1.5L21 11.2l-.5-1.1-1.1-.5 1.1-.5L21 8Z"/></svg>`;
  function photoOf(m) { return m.photo || ""; }
  function photoHTML(m, focus) {
    return m.photo
      ? `<img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" style="object-position:50% ${focus}%" />`
      : `<div class="ph"></div>`;
  }
  function cardHTML(m, opts = {}) {
    const pos = (m.positions || [])[0] || "—";
    const focus = m.focus ?? 18;
    return `
    <article class="card" ${opts.static ? "" : `tabindex="0" data-id="${esc(m.id)}"`}>
      <div class="mcard-stage">
        <div class="mcard-photo">${photoHTML(m, focus)}</div>
        <img class="mcard-frame" src="assets/member-frame.webp" alt="" draggable="false" />
      </div>
      <div class="mcard-name"><span>${esc(m.name)}</span></div>
      <div class="card-info">
        <div class="card-row">${ICON_USER}<b>Position</b><span>${esc(pos)}</span></div>
        <div class="card-row">${ICON_WAND}<b>Year</b><span>${esc(m.year)}</span></div>
      </div>
    </article>`;
  }
  App.cardHTML = cardHTML;
  App.fitNames = () => requestAnimationFrame(fitNames);
  /* ลำดับสมาชิก: "az" = เรียงชื่อ A-Z อัตโนมัติ, "manual" = ตามที่แอดมินจัดเอง */
  const byName = new Intl.Collator(["en", "th"], { sensitivity: "base", numeric: true });
  App.compareNames = (a, b) => byName.compare((a.name || "").trim(), (b.name || "").trim());
  App.orderedMembers = () => {
    const ms = App.data.members;
    return App.data.site.memberSort === "manual" ? ms.slice() : ms.slice().sort(App.compareNames);
  };
  function renderMembers() {
    const q = ($("#memberSearch").value || "").trim().toLowerCase();
    const list = App.orderedMembers().filter((m) =>
      !q || [m.name, m.mbti, m.year, ...(m.positions || [])].join(" ").toLowerCase().includes(q));
    $("#cards").innerHTML = list.map(cardHTML).join("");
    $("#membersEmpty").hidden = list.length > 0;
    requestAnimationFrame(fitNames);
  }
  function fitNames() {
    $$(".mcard-name span").forEach((sp) => {
      sp.style.fontSize = "";
      let fs = parseFloat(getComputedStyle(sp).fontSize);
      while (sp.scrollWidth > sp.clientWidth && fs > 10) sp.style.fontSize = (fs -= 0.5) + "px";
    });
  }
  window.addEventListener("resize", fitNames);
  $("#memberSearch").addEventListener("input", renderMembers);

  /* ---------- Peek (hover expand) ---------- */
  const peek = $("#peek");
  let peekFor = null, hideTimer = null;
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
  let showTimer = null, swapTimer = null, pending = null;
  const SWAP_MS = 260;
  function place(card) {
    const r = card.getBoundingClientRect();
    const pw = peek.offsetWidth || 640, ph = peek.offsetHeight || 420;
    let x = r.left + r.width / 2 - pw / 2, y = r.top + r.height / 2 - ph / 2;
    x = Math.max(12, Math.min(innerWidth - pw - 12, x));
    y = Math.max(100, Math.min(innerHeight - ph - 12, y));
    peek.style.left = x + "px";
    peek.style.top = y + "px";
    peek.style.setProperty("--ox", r.left + r.width / 2 - x + "px");
    peek.style.setProperty("--oy", r.top + r.height / 2 - y + "px");
  }
  function openFor(card) {
    const m = App.data.members.find((x) => x.id === card.dataset.id);
    if (!m) return;
    peek.innerHTML = peekHTML(m);
    peekFor = card;
    place(card);
    card.classList.add("lifted");
    peek.getBoundingClientRect(); // ให้เบราว์เซอร์รับตำแหน่งก่อนเริ่มแอนิเมชัน
    peek.classList.add("show");
  }
  /* ขอเปิดการ์ด: หน่วงนิดหน่อยกันการกระพริบตอนลากเมาส์ผ่าน และถ้ามีการ์ดอื่นเปิดอยู่ให้ค่อย ๆ ปิดก่อน */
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
    }, instant ? 0 : 110);
  }
  function closePeek() {
    peek.classList.remove("show");
    if (peekFor) peekFor.classList.remove("lifted");
  }
  function hidePeek() {
    clearTimeout(showTimer); clearTimeout(swapTimer); pending = null;
    closePeek();
    peekFor = null;
  }
  const canHover = matchMedia("(hover: hover)").matches;
  const cards = $("#cards");
  const leaveSoon = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hidePeek, 180); };
  if (canHover) {
    cards.addEventListener("mouseover", (e) => { const c = e.target.closest(".card"); if (c) showPeek(c); });
    cards.addEventListener("mouseout", (e) => {
      const c = e.target.closest(".card");
      if (c && !c.contains(e.relatedTarget) && !peek.contains(e.relatedTarget)) {
        if (pending === c) { clearTimeout(showTimer); pending = null; }
        leaveSoon();
      }
    });
    peek.addEventListener("mouseenter", () => clearTimeout(hideTimer));
    peek.addEventListener("mouseleave", (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || e.relatedTarget.closest(".card") !== peekFor) leaveSoon(); });
  }
  cards.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (!c) return;
    if (peekFor === c && !canHover) hidePeek(); else showPeek(c, true);
  });
  cards.addEventListener("focusin", (e) => { const c = e.target.closest(".card"); if (c) showPeek(c); });
  cards.addEventListener("focusout", leaveSoon);
  document.addEventListener("click", (e) => { if (!e.target.closest(".card") && !peek.contains(e.target)) hidePeek(); });
  window.addEventListener("scroll", () => peekFor && hidePeek(), { passive: true });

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

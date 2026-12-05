/* Fısıltı — basit mesajlaşma uygulaması (yalnızca tarayıcıda, veriler localStorage'da) */
(() => {
  "use strict";

  /* ---------------- İkonlar ---------------- */
  const I = {
    search: '<svg viewBox="0 0 24 24" width="24"><path d="M10.5 3a7.5 7.5 0 0 1 5.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1 1 10.5 3zm0 2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="26"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="26"><path d="M15.4 4.6 8 12l7.4 7.4-1.4 1.4L5.2 12 14 3.2z"/></svg>',
    chats: '<svg viewBox="0 0 24 24" width="22"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3.5 6.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4.5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>',
    stories: '<svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9" stroke-dasharray="4 2.2"/><circle cx="12" cy="10" r="2.6"/><path d="M7.5 17a5 5 0 0 1 9 0"/></svg>',
    calls: '<svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M5 3.5h3.5l1.8 4.5-2.3 1.4a11 11 0 0 0 6.6 6.6l1.4-2.3 4.5 1.8V19a2 2 0 0 1-2 2A17 17 0 0 1 3 5.5a2 2 0 0 1 2-2z"/></svg>',
    profile: '<svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><rect x="4" y="15" width="16" height="6" rx="3"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="22"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
    phoneSm: '<svg viewBox="0 0 24 24" width="14"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="24"><path d="M3 6h12a2 2 0 0 1 2 2v1.5l4-2.5v10l-4-2.5V16a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="22"><path d="M3 20.5 21 12 3 3.5V10l12 2-12 2z"/></svg>',
    mic: '<svg viewBox="0 0 24 24" width="14"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z"/></svg>',
    micLg: '<svg viewBox="0 0 24 24" width="22"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11z"/></svg>',
    sticker: '<svg viewBox="0 0 24 24" width="14"><path d="M5 3h14a2 2 0 0 1 2 2v9l-7 7H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm8 16 6-6h-4a2 2 0 0 0-2 2z"/></svg>',
    smile: '<svg viewBox="0 0 24 24" width="24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0" stroke-linecap="round"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/></svg>',
    clip: '<svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L15 7"/></svg>',
    tick: '<svg viewBox="0 0 16 12" width="15"><path d="M1 6.5 4.5 10 11 2.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    ticks: '<svg viewBox="0 0 20 12" width="17"><path d="M1 6.5 4.5 10 11 2.5M8 9l1 1 6.5-7.5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
    play: '<svg viewBox="0 0 24 24" width="16"><path d="M7 4v16l13-8z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="16"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>',
    missed: '<svg viewBox="0 0 24 24" width="14"><path d="M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
    arrIn: '<svg viewBox="0 0 24 24" width="14"><path d="M17 5.6 8.4 14.2V9H6.4v8.6H15v-2H9.8L18.4 7z"/></svg>',
    arrOut: '<svg viewBox="0 0 24 24" width="14"><path d="M7 18.4l8.6-8.6V15h2V6.4H9v2h5.2L5.6 17z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" width="18"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 1 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" width="18"><path d="M6 10V8a6 6 0 1 1 12 0v2h1a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1zm2 0h8V8a4 4 0 1 0-8 0z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" width="18"><path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7z"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="18"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 8v7h2v-7zm0-4v2h2V6z"/></svg>',
  };

  /* ---------------- Örnek veriler ---------------- */
  const PALETTES = [
    ["#ff6b6b", "#c0392b"], ["#4facfe", "#1565c0"], ["#a18cd1", "#6a3fb5"], ["#f6d365", "#e08e0b"],
    ["#43e97b", "#16a34a"], ["#fa709a", "#c2185b"], ["#30cfd0", "#0f766e"], ["#f093fb", "#9333ea"],
  ];
  const now = Date.now();
  const min = 60e3, hour = 60 * min, day = 24 * hour;

  const SEED = {
    me: { name: "Ahmet Yılmaz", about: "Fısıltı ile sessizce bağlantıdayım 🌿", phone: "+90 5XX XXX 12 34" },
    chats: [
      { id: "selin", name: "Selin", type: "personal", story: false, online: true, unread: 2, pal: 0,
        msgs: [
          { from: "me", text: "Selin! Nasılsın?", t: now - 2 * day, st: 2 },
          { from: "them", text: "İyiyim, sen? 😊", t: now - 2 * day + 5 * min },
          { from: "them", text: "Merhaba Ahmet, görüşmeyeli uzun zaman oldu.", t: now - 20 * min },
          { from: "them", text: "Bu hafta sonu buluşalım mı? 😄", t: now - 19 * min },
        ] },
      { id: "ofis", name: "Mira Ofis", type: "personal", story: true, unread: 0, pal: 1,
        msgs: [
          { from: "them", kind: "call", text: "Cevapsız sesli arama", t: now - 23 * min },
        ] },
      { id: "sena", name: "Sena K.", type: "personal", story: false, unread: 1, pal: 5,
        msgs: [
          { from: "me", text: "Raporu gönderdim, kontrol eder misin?", t: now - 1 * day, st: 2 },
          { from: "them", text: "Günaydın Ahmet, umarım projeyi bitirmişsindir. Öğleden sonra müşteriyle toplantımız var.", t: now - 26 * min },
        ] },
      { id: "mert", name: "Mert D.", type: "personal", story: true, unread: 0, pal: 2,
        msgs: [
          { from: "them", text: "Dünkü raporu e-postayla gönderdim.", t: now - 40 * min },
          { from: "me", text: "Dünkü raporu sana e-postayla gönderdim, bir göz atıp bilgi verir misin?", t: now - 34 * min, st: 2 },
        ] },
      { id: "anneanne", name: "Anneanne", type: "personal", story: false, unread: 0, pal: 3,
        msgs: [
          { from: "me", text: "Anneanneciğim nasılsın? ❤️", t: now - 60 * min, st: 1 },
          { from: "them", kind: "sticker", text: "🥰", t: now - 50 * min },
        ] },
      { id: "levent", name: "Levent Taş", type: "personal", story: false, unread: 0, pal: 6,
        msgs: [
          { from: "them", kind: "voice", dur: 36, t: now - 70 * min },
        ] },
      { id: "aile", name: "Aile 👨‍👩‍👧", type: "group", unread: 5, pal: 4, members: ["Annem", "Babam", "Elif"],
        msgs: [
          { from: "Annem", text: "Akşam yemeğe geliyor musunuz?", t: now - 90 * min },
          { from: "Elif", text: "Ben geliyorum 🙋‍♀️", t: now - 85 * min },
          { from: "Babam", text: "Ekmek alın gelirken", t: now - 80 * min },
        ] },
      { id: "kod", name: "Kod Ekibi", type: "group", unread: 7, pal: 7, members: ["Deniz", "Can", "Ece"],
        msgs: [
          { from: "Deniz", text: "Sürüm 2.0 bugün yayında 🚀", t: now - 3 * hour },
          { from: "Can", text: "Testler yeşil, hadi gidelir!", t: now - 2.5 * hour },
        ] },
      { id: "futbol", name: "Halı Saha ⚽", type: "group", unread: 0, pal: 0, members: ["Burak", "Emre"],
        msgs: [{ from: "Burak", text: "Perşembe 21:00 sahayı tuttum", t: now - 5 * hour }] },
      { id: "kitap", name: "Kitap Kulübü", type: "community", unread: 12, pal: 2, members: ["Zeynep", "Aylin"],
        msgs: [{ from: "Zeynep", text: "Bu ayın kitabı: Kürk Mantolu Madonna 📚", t: now - 6 * hour }] },
      { id: "mahalle", name: "Moda Mahallesi", type: "community", unread: 24, pal: 6, members: ["Yönetim"],
        msgs: [{ from: "Yönetim", text: "Pazar günü sahil temizliği var, herkesi bekliyoruz 🌊", t: now - 8 * hour }] },
    ],
    calls: [
      { id: "ofis", dir: "missed", video: false, t: now - 23 * min },
      { id: "selin", dir: "in", video: true, t: now - 3 * hour },
      { id: "anneanne", dir: "out", video: false, t: now - 1 * day },
      { id: "mert", dir: "missed", video: false, t: now - 2 * day },
      { id: "levent", dir: "out", video: true, t: now - 3 * day },
    ],
    stories: [
      { id: "ofis", text: "Yeni ofisimize hoş geldiniz! 🏢", bg: ["#1565c0", "#4facfe"], t: now - 2 * hour },
      { id: "mert", text: "Sabah koşusu tamam 🏃‍♂️ 10 km", bg: ["#6a3fb5", "#a18cd1"], t: now - 4 * hour },
      { id: "sena", text: "Kahve molası ☕", bg: ["#c2185b", "#fa709a"], t: now - 7 * hour, seen: true },
    ],
  };

  const REPLIES = [
    "Harika fikir! 👍", "Tamamdır, haberleşiriz.", "Haha 😂", "Bir dakika, birazdan dönüyorum.",
    "Kesinlikle katılıyorum.", "Gerçekten mi? 😮", "Süper, teşekkürler! 🙏", "Olur, ne zaman uygunsun?",
    "Bunu duyduğuma sevindim 😊", "Akşam konuşalım mı?",
  ];
  const EMOJIS = ["😀", "😂", "😍", "🥰", "😎", "🤔", "😢", "😡", "👍", "🙏", "👏", "🎉", "❤️", "🔥", "✨", "🌿", "☕", "🚀"];

  /* ---------------- Durum ---------------- */
  const KEY = "fisilti-v1";
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db || !db.chats) db = JSON.parse(JSON.stringify(SEED));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };

  const ui = { tab: "personal", page: "chats", query: "", searchOpen: false, open: null };
  const app = document.getElementById("app");
  const chatById = (id) => db.chats.find((c) => c.id === id);

  /* ---------------- Yardımcılar ---------------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const initials = (n) => n.replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toLocaleUpperCase("tr") || "?";
  const avatar = (c, cls = "") => {
    const [a, b] = PALETTES[(c.pal || 0) % PALETTES.length];
    return `<div class="avatar ${cls}" style="background:linear-gradient(135deg,${a},${b})">${esc(initials(c.name))}${c.online && !cls.includes("lg") ? '<i class="online"></i>' : ""}</div>`;
  };
  const hhmm = (t) => new Date(t).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const relTime = (t) => {
    const d = new Date(t), today = new Date();
    const diff = Math.floor((new Date(today.toDateString()) - new Date(d.toDateString())) / day);
    if (diff === 0) return hhmm(t);
    if (diff === 1) return "Dün";
    if (diff < 7) return d.toLocaleDateString("tr-TR", { weekday: "long" });
    return d.toLocaleDateString("tr-TR");
  };
  const dayLabel = (t) => { const r = relTime(t); return /:/.test(r) ? "Bugün" : r; };
  const last = (c) => c.msgs[c.msgs.length - 1];
  const fmtDur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const unreadOf = (type) => db.chats.filter((c) => c.type === type && c.unread > 0).length;

  function toast(msg) {
    document.querySelectorAll(".toast").forEach((e) => e.remove());
    const el = document.createElement("div");
    el.className = "toast"; el.textContent = msg;
    app.appendChild(el); setTimeout(() => el.remove(), 1800);
  }

  function preview(c) {
    const m = last(c);
    if (!m) return { html: "Henüz mesaj yok", cls: "" };
    const who = c.type !== "personal" && m.from !== "me" ? `${esc(m.from)}: ` : "";
    if (m.kind === "call") return { html: `<span class="ic">${I.missed}</span>${esc(m.text)}`, cls: "missed" };
    if (m.kind === "sticker") return { html: `${who}<span class="ic">${I.sticker}</span>Çıkartma`, cls: "" };
    if (m.kind === "voice") return { html: `${who}<span class="ic">${I.mic}</span>${fmtDur(m.dur)}`, cls: "voice" };
    return { html: who + esc(m.text), cls: "" };
  }

  /* ---------------- Görünümler ---------------- */
  function render() {
    if (ui.open) return renderConversation();
    const body = { chats: chatsPage, stories: storiesPage, calls: callsPage, profile: profilePage }[ui.page]();
    app.innerHTML = `<section class="view">${body}${nav()}</section>`;
    bindCommon();
  }

  function nav() {
    const unread = db.chats.filter((c) => c.unread > 0).length;
    const items = [
      ["chats", "Sohbetler", I.chats, unread],
      ["stories", "Hikayeler", I.stories, db.stories.filter((s) => !s.seen).length],
      ["calls", "Aramalar", I.calls, db.calls.filter((c) => c.dir === "missed" && !c.seen).length],
      ["profile", "Profil", I.profile, 0],
    ];
    return `<nav class="nav">${items.map(([k, l, ic, n]) =>
      `<button data-nav="${k}" class="${ui.page === k ? "active" : ""}"><span class="nav-ic">${ic}${n && ui.page !== k ? `<i class="dot">${n}</i>` : ""}</span>${l}</button>`).join("")}</nav>`;
  }

  function chatsPage() {
    const tabs = [["personal", "Kişisel"], ["group", "Gruplar"], ["community", "Topluluklar"]];
    const q = ui.query.toLocaleLowerCase("tr");
    const list = db.chats
      .filter((c) => (q ? true : c.type === ui.tab))
      .filter((c) => !q || c.name.toLocaleLowerCase("tr").includes(q) || c.msgs.some((m) => (m.text || "").toLocaleLowerCase("tr").includes(q)))
      .sort((a, b) => (last(b)?.t || 0) - (last(a)?.t || 0));

    return `
      <header class="top">
        <div class="top-row">
          <button class="icon-btn" data-act="search" aria-label="Ara">${I.search}</button>
          <button class="icon-btn" data-act="new" aria-label="Yeni sohbet">${I.plus}</button>
        </div>
        <div class="brand"><h1>Fısıltı</h1></div>
        <label class="search ${ui.searchOpen ? "open" : ""}">${I.search}<input id="q" placeholder="Sohbet veya mesaj ara" value="${esc(ui.query)}"></label>
        <div class="tabs">${tabs.map(([k, l]) => {
          const n = unreadOf(k);
          return `<button class="tab ${ui.tab === k && !q ? "active" : ""}" data-tab="${k}">${l}${n ? `<span class="count">${n}</span>` : ""}</button>`;
        }).join("")}</div>
      </header>
      <div class="scroll" id="list">
        ${list.length ? list.map(chatRow).join("") : `<div class="empty">${q ? "Sonuç bulunamadı" : "Burada henüz sohbet yok.<br>Sağ üstteki + ile yeni bir sohbet başlat."}</div>`}
      </div>`;
  }

  function chatRow(c) {
    const m = last(c), p = preview(c);
    const ticks = m && m.from === "me" ? `<span class="ticks ${m.st === 2 ? "read" : ""}">${m.st ? I.ticks : I.tick}</span>` : "";
    const hasStory = db.stories.some((s) => s.id === c.id && !s.seen);
    return `
      <button class="chat-item" data-open="${c.id}">
        ${avatar(c, hasStory ? "ring" : "")}
        <div class="chat-main">
          <div class="chat-row"><span class="chat-name">${esc(c.name)}</span><span class="chat-time ${c.unread ? "unread" : ""}">${m ? relTime(m.t) : ""}</span></div>
          <div class="chat-body-row">
            <div class="chat-preview ${p.cls}">${p.html}</div>
            <div class="chat-side">${c.unread ? `<span class="badge">${c.unread}</span>` : ticks}</div>
          </div>
        </div>
      </button>`;
  }

  function storiesPage() {
    const row = (s) => {
      const c = chatById(s.id);
      return `<button class="row" data-story="${s.id}">${avatar(c, s.seen ? "" : "ring")}<div class="grow"><b>${esc(c.name)}</b><small>${relTime(s.t)}</small></div></button>`;
    };
    const fresh = db.stories.filter((s) => !s.seen), seen = db.stories.filter((s) => s.seen);
    return `
      <div class="page-title">Hikayeler</div>
      <div class="scroll">
        <button class="row" data-act="my-story">
          <div style="position:relative">${avatar({ name: db.me.name, pal: 4 })}<i class="add-mark">+</i></div>
          <div class="grow"><b>Hikayem</b><small>${db.myStory ? "Hikayeni görüntülemek için dokun" : "Hikaye eklemek için dokun"}</small></div>
        </button>
        ${fresh.length ? `<div class="section-label">Son güncellemeler</div>${fresh.map(row).join("")}` : ""}
        ${seen.length ? `<div class="section-label">Görüntülenenler</div>${seen.map(row).join("")}` : ""}
      </div>`;
  }

  function callsPage() {
    const label = { missed: "Cevapsız", in: "Gelen", out: "Giden" };
    return `
      <div class="page-title">Aramalar</div>
      <div class="scroll">
        <div class="section-label">Son aramalar</div>
        ${db.calls.slice().sort((a, b) => b.t - a.t).map((k) => {
          const c = chatById(k.id);
          return `<div class="row">${avatar(c)}<div class="grow"><b>${esc(c.name)}</b>
            <small class="${k.dir === "missed" ? "missed" : ""}">${k.dir === "out" ? I.arrOut : I.arrIn} ${label[k.dir]} · ${relTime(k.t)}</small></div>
            <button class="icon-btn act" data-call="${k.id}" data-video="${k.video ? 1 : 0}" aria-label="Ara">${k.video ? I.video : I.phone}</button></div>`;
        }).join("")}
      </div>`;
  }

  function profilePage() {
    const me = db.me;
    const total = db.chats.reduce((n, c) => n + c.msgs.filter((m) => m.from === "me").length, 0);
    return `
      <div class="page-title">Profil</div>
      <div class="scroll">
        <div class="profile-card">${avatar({ name: me.name, pal: 4 }, "lg")}<h2>${esc(me.name)}</h2><p>${esc(me.about)}</p><p>${esc(me.phone)}</p></div>
        <button class="setting" data-act="edit-name"><span class="si">${I.profile}</span><span class="grow">Adını düzenle<small>${esc(me.name)}</small></span></button>
        <button class="setting" data-act="edit-about"><span class="si">${I.info}</span><span class="grow">Hakkımda<small>${esc(me.about)}</small></span></button>
        <button class="setting" data-act="noop"><span class="si">${I.bell}</span><span class="grow">Bildirimler<small>Mesaj, grup ve arama sesleri</small></span></button>
        <button class="setting" data-act="noop"><span class="si">${I.lock}</span><span class="grow">Gizlilik<small>Uçtan uca şifreli · ${total} mesaj gönderdin</small></span></button>
        <button class="setting" data-act="reset"><span class="si" style="color:var(--red);background:#3a1515">${I.trash}</span><span class="grow">Verileri sıfırla<small>Tüm sohbetleri başlangıç haline döndür</small></span></button>
      </div>`;
  }

  /* ---------------- Sohbet ekranı ---------------- */
  let typingTimer = null;
  function renderConversation(animate = false) {
    const c = chatById(ui.open);
    if (!c) { ui.open = null; return render(); }
    c.unread = 0; save();
    const sub = c.type === "personal" ? (c.typing ? "yazıyor…" : c.online ? "çevrimiçi" : "son görülme yakın zamanda")
      : (c.typing ? `${esc(c.typing)} yazıyor…` : `${(c.members || []).concat("Sen").join(", ")}`);
    let lastDay = "";
    const msgs = c.msgs.map((m) => {
      let sep = "";
      const dl = dayLabel(m.t);
      if (dl !== lastDay) { lastDay = dl; sep = `<div class="day-sep">${dl}</div>`; }
      return sep + bubble(c, m);
    }).join("");

    app.innerHTML = `
      <section class="view ${animate ? "slide-in" : ""}">
        <header class="conv-head">
          <button class="icon-btn" data-act="back" aria-label="Geri">${I.back}</button>
          ${avatar(c, "sm")}
          <div class="who"><b>${esc(c.name)}</b><small class="${c.typing ? "typing" : ""}">${sub}</small></div>
          <button class="icon-btn" data-call="${c.id}" data-video="1" aria-label="Görüntülü ara">${I.video}</button>
          <button class="icon-btn" data-call="${c.id}" data-video="0" aria-label="Sesli ara">${I.phone}</button>
        </header>
        <div class="scroll messages" id="msgs">${msgs || '<div class="empty">Bir fısıltıyla başla 🌿</div>'}</div>
        <div class="emoji-bar" id="emojis">${EMOJIS.map((e) => `<button data-emoji="${e}">${e}</button>`).join("")}</div>
        <footer class="composer">
          <div class="field">
            <button class="icon-btn" data-act="emoji" aria-label="Emoji" style="width:34px;height:34px;color:var(--muted)">${I.smile}</button>
            <textarea id="input" rows="1" placeholder="Mesaj yaz"></textarea>
            <button class="icon-btn" data-act="sticker" aria-label="Çıkartma gönder" style="width:34px;height:34px;color:var(--muted)">${I.clip}</button>
          </div>
          <button class="send" id="send" aria-label="Gönder">${I.micLg}</button>
        </footer>
      </section>`;

    const box = document.getElementById("msgs");
    box.scrollTop = box.scrollHeight;
    const input = document.getElementById("input"), sendBtn = document.getElementById("send");
    const sync = () => {
      input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 110) + "px";
      sendBtn.innerHTML = input.value.trim() ? I.send : I.micLg;
    };
    input.addEventListener("input", sync);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    sendBtn.addEventListener("click", () => (input.value.trim() ? send() : sendVoice()));
    if (window.matchMedia("(pointer:fine)").matches) input.focus();
    bindCommon();
  }

  function bubble(c, m) {
    const time = hhmm(m.t);
    const ticks = m.from === "me" ? `<span class="ticks ${m.st === 2 ? "read" : ""}" style="${m.st === 2 ? "color:#0a5d0a;opacity:1" : ""}">${m.st ? I.ticks : I.tick}</span>` : "";
    const meta = `<div class="meta">${time}${ticks}</div>`;
    const dir = m.from === "me" ? "out" : "in";
    const who = c.type !== "personal" && m.from !== "me"
      ? `<div style="font-size:12px;font-weight:700;color:${PALETTES[[...m.from].length % PALETTES.length][0]};margin-bottom:2px">${esc(m.from)}</div>` : "";
    if (m.kind === "call") return `<div class="msg sys">${I.missed} ${esc(m.text)} · ${time}</div>`;
    if (m.kind === "sticker") return `<div class="msg sticker ${dir}">${esc(m.text)}${meta}</div>`;
    if (m.kind === "voice") {
      const bars = Array.from({ length: 28 }, (_, i) => `<i style="height:${6 + Math.abs(Math.sin(i * 1.7 + m.dur)) * 18}px"></i>`).join("");
      return `<div class="msg ${dir}">${who}<div class="voice"><button class="play" data-voice>${I.play}</button><div class="wave">${bars}</div><small>${fmtDur(m.dur)}</small></div>${meta}</div>`;
    }
    return `<div class="msg ${dir}">${who}${esc(m.text).replace(/\n/g, "<br>")}${meta}</div>`;
  }

  function push(c, msg) {
    c.msgs.push(msg); save();
    if (ui.open === c.id) renderConversation();
  }

  function send() {
    const input = document.getElementById("input");
    const text = input.value.trim();
    if (!text) return;
    const c = chatById(ui.open);
    push(c, { from: "me", text, t: Date.now(), st: 0 });
    scheduleReply(c);
  }
  function sendVoice() {
    const c = chatById(ui.open);
    push(c, { from: "me", kind: "voice", dur: 3 + Math.floor(Math.random() * 40), t: Date.now(), st: 0 });
    scheduleReply(c);
  }
  function sendSticker(emoji) {
    const c = chatById(ui.open);
    push(c, { from: "me", kind: "sticker", text: emoji, t: Date.now(), st: 0 });
    scheduleReply(c);
  }

  function scheduleReply(c) {
    clearTimeout(typingTimer);
    const mine = c.msgs.filter((m) => m.from === "me" && m.st < 2);
    setTimeout(() => { mine.forEach((m) => (m.st = Math.max(m.st, 1))); save(); if (ui.open === c.id) renderConversation(); else render(); }, 500);
    typingTimer = setTimeout(() => {
      mine.forEach((m) => (m.st = 2));
      const sender = c.type === "personal" ? "them" : c.members[Math.floor(Math.random() * c.members.length)];
      c.typing = c.type === "personal" ? true : sender;
      save(); ui.open === c.id ? renderConversation() : render();
      typingTimer = setTimeout(() => {
        c.typing = false;
        c.msgs.push({ from: sender, text: REPLIES[Math.floor(Math.random() * REPLIES.length)], t: Date.now() });
        if (ui.open !== c.id) c.unread = (c.unread || 0) + 1;
        save(); ui.open === c.id ? renderConversation() : render();
      }, 1400 + Math.random() * 1200);
    }, 1100);
  }

  /* ---------------- Sayfa sayfa (modal) ---------------- */
  function sheet(title, inner, onBind) {
    const bg = document.createElement("div");
    bg.className = "sheet-bg";
    bg.innerHTML = `<div class="sheet"><div class="grab"></div><h3>${title}</h3>${inner}</div>`;
    bg.addEventListener("click", (e) => { if (e.target === bg) bg.remove(); });
    app.appendChild(bg);
    onBind && onBind(bg);
    return bg;
  }

  function ask(title, value = "", placeholder = "", okText = "Kaydet", noInput = false) {
    return new Promise((resolve) => {
      const bg = sheet(esc(title), `<form style="display:flex;flex-direction:column;gap:12px;padding:0 18px">
        ${noInput ? "" : `<input id="ask" value="${esc(value)}" placeholder="${esc(placeholder)}" style="background:var(--surface-2);border:0;outline:0;border-radius:12px;padding:13px 14px;font-size:16px">`}
        <div style="display:flex;gap:10px"><button type="button" data-x style="flex:1;padding:13px;border-radius:12px;background:var(--surface-2)">Vazgeç</button>
        <button style="flex:1;padding:13px;border-radius:12px;background:${noInput ? "var(--red)" : "var(--green)"};color:#000;font-weight:700">${esc(okText)}</button></div></form>`, (el) => {
        const inp = el.querySelector("#ask"); if (inp) setTimeout(() => inp.focus(), 50);
        el.querySelector("[data-x]").addEventListener("click", () => { el.remove(); resolve(null); });
        el.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); el.remove(); resolve(noInput ? true : inp.value); });
      });
      bg.addEventListener("click", (e) => { if (e.target === bg) resolve(null); });
    });
  }

  function newChatSheet() {
    const people = [
      ["Kerem Aksoy", 1], ["Derya Polat", 5], ["Onur Kaya", 2], ["Buse Demir", 7], ["Tolga Er", 6],
    ].filter(([n]) => !db.chats.some((c) => c.name === n));
    sheet("Yeni sohbet", `
      <div class="scroll">
        <button class="row" data-new-group><div class="avatar" style="background:var(--green-dim);color:var(--green)">${I.plus}</div><div class="grow"><b>Yeni grup</b><small>Birden fazla kişiyle fısılda</small></div></button>
        <div class="section-label">Kişiler</div>
        ${people.map(([n, p]) => `<button class="row" data-person="${esc(n)}" data-pal="${p}">${avatar({ name: n, pal: p })}<div class="grow"><b>${esc(n)}</b><small>Merhaba! Ben de Fısıltı kullanıyorum.</small></div></button>`).join("") || '<div class="empty">Tüm kişilerle zaten sohbet ediyorsun</div>'}
      </div>`, (bg) => {
      bg.querySelectorAll("[data-person]").forEach((b) => b.addEventListener("click", () => {
        const id = "u" + Date.now();
        db.chats.push({ id, name: b.dataset.person, type: "personal", unread: 0, pal: +b.dataset.pal, msgs: [] });
        save(); bg.remove(); openChat(id);
      }));
      bg.querySelector("[data-new-group]").addEventListener("click", async () => {
        bg.remove();
        const name = await ask("Yeni grup", "", "Grup adı", "Oluştur");
        if (!name || !name.trim()) return;
        const id = "g" + Date.now();
        db.chats.push({ id, name: name.trim(), type: "group", unread: 0, pal: Math.floor(Math.random() * 8), members: ["Kerem", "Derya"], msgs: [] });
        save(); ui.tab = "group"; openChat(id);
      });
    });
  }

  function showStory(s, mine = false) {
    const c = mine ? { name: db.me.name, pal: 4 } : chatById(s.id);
    const el = document.createElement("div");
    el.className = "story-view";
    el.style.background = `linear-gradient(160deg,${s.bg[0]},${s.bg[1]})`;
    el.innerHTML = `<div class="bar"><i></i></div><div class="who">${avatar(c, "sm")}<div><b>${esc(mine ? "Hikayem" : c.name)}</b><br><small>${relTime(s.t)}</small></div></div><div class="txt">${esc(s.text)}</div>`;
    const close = () => { el.remove(); if (!mine) { s.seen = true; save(); } render(); };
    el.addEventListener("click", close);
    const t = setTimeout(close, 4000);
    el.addEventListener("click", () => clearTimeout(t));
    app.appendChild(el);
  }

  function callScreen(id, video) {
    const c = chatById(id);
    db.calls.push({ id, dir: "out", video, t: Date.now() }); save();
    const el = document.createElement("div");
    el.className = "story-view";
    el.style.background = "linear-gradient(180deg,#0f2a0f,#050505)";
    el.innerHTML = `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px">${avatar(c, "lg")}<h2>${esc(c.name)}</h2><small id="cs" style="color:var(--muted)">${video ? "Görüntülü" : "Sesli"} arama · Çalıyor…</small></div>
      <button style="align-self:center;width:68px;height:68px;border-radius:50%;background:var(--red);display:grid;place-items:center;margin-bottom:30px;transform:rotate(135deg)">${I.phone}</button>`;
    app.appendChild(el);
    let sec = 0, iv;
    const t = setTimeout(() => { iv = setInterval(() => { sec++; const cs = el.querySelector("#cs"); if (cs) cs.textContent = fmtDur(sec); }, 1000); }, 2000);
    el.querySelector("button").addEventListener("click", () => { clearTimeout(t); clearInterval(iv); el.remove(); toast("Arama sonlandı"); render(); });
  }

  /* ---------------- Olaylar ---------------- */
  function openChat(id) { ui.open = id; ui.searchOpen = false; ui.query = ""; renderConversation(true); }

  function bindCommon() {
    app.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => { ui.page = b.dataset.nav; if (ui.page === "calls") db.calls.forEach((k) => (k.seen = true)); save(); render(); }));
    app.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => { ui.tab = b.dataset.tab; ui.query = ""; render(); }));
    app.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => openChat(b.dataset.open)));
    app.querySelectorAll("[data-story]").forEach((b) => b.addEventListener("click", () => showStory(db.stories.find((s) => s.id === b.dataset.story))));
    app.querySelectorAll("[data-call]").forEach((b) => b.addEventListener("click", () => callScreen(b.dataset.call, b.dataset.video === "1")));
    app.querySelectorAll("[data-emoji]").forEach((b) => b.addEventListener("click", () => {
      const input = document.getElementById("input");
      input.value += b.dataset.emoji; input.dispatchEvent(new Event("input")); input.focus();
    }));
    app.querySelectorAll("[data-voice]").forEach((b) => b.addEventListener("click", () => {
      b.innerHTML = I.pause; setTimeout(() => (b.innerHTML = I.play), 2000);
    }));
    const q = document.getElementById("q");
    if (q) {
      q.addEventListener("input", () => {
        ui.query = q.value;
        const pos = q.selectionStart; render();
        const nq = document.getElementById("q"); nq.focus(); nq.setSelectionRange(pos, pos);
      });
      if (ui.searchOpen && !ui.query) q.focus();
    }
    app.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => actions[b.dataset.act]?.()));
  }

  const actions = {
    search() { ui.searchOpen = !ui.searchOpen; if (!ui.searchOpen) ui.query = ""; render(); },
    new: newChatSheet,
    back() { clearTimeout(typingTimer); const c = chatById(ui.open); if (c) c.typing = false; ui.open = null; render(); },
    emoji() { document.getElementById("emojis").classList.toggle("open"); },
    sticker() {
      const s = ["🥰", "😎", "🐱", "🌿", "🎉", "🤝", "☕", "🫶"];
      sheet("Çıkartmalar", `<div style="display:flex;flex-wrap:wrap;gap:6px;padding:0 14px">${s.map((e) => `<button data-st="${e}" style="font-size:44px;width:72px;height:72px;border-radius:14px;background:var(--surface-2)">${e}</button>`).join("")}</div>`,
        (bg) => bg.querySelectorAll("[data-st]").forEach((b) => b.addEventListener("click", () => { bg.remove(); sendSticker(b.dataset.st); })));
    },
    async "my-story"() {
      if (db.myStory) return showStory(db.myStory, true);
      const text = await ask("Hikaye ekle", "", "Hikayene ne yazmak istersin?", "Paylaş");
      if (!text || !text.trim()) return;
      db.myStory = { text: text.trim(), bg: ["#16a34a", "#3ddc3d"], t: Date.now() };
      save(); render(); toast("Hikaye paylaşıldı");
    },
    async "edit-name"() { const v = await ask("Adın", db.me.name); if (v && v.trim()) { db.me.name = v.trim(); save(); render(); } },
    async "edit-about"() { const v = await ask("Hakkımda", db.me.about); if (v !== null) { db.me.about = v.trim(); save(); render(); } },
    noop() { toast("Yakında 🌿"); },
    async reset() { if (await ask("Tüm veriler sıfırlansın mı?", "", "", "Sıfırla", true)) { localStorage.removeItem(KEY); db = JSON.parse(JSON.stringify(SEED)); ui.page = "chats"; ui.tab = "personal"; save(); render(); toast("Sıfırlandı"); } },
  };

  /* Saat */
  const clock = document.getElementById("clock");
  const tick = () => (clock.textContent = new Date().toLocaleTimeString("tr-TR", { hour: "numeric", minute: "2-digit" }));
  tick(); setInterval(tick, 30e3);

  render();
})();

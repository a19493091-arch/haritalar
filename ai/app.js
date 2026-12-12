// Zeka: tarayıcıda çalışan, Claude ile konuşan Türkçe yapay zeka asistanı.
// İki ortamda çalışır:
//  - claude.ai içinde (artifact): görüntüleyenin kendi Claude hesabıyla, "sample" yeteneği üzerinden; anahtar gerekmez.
//  - Yerelde: Anthropic SDK ile, kullanıcının girdiği API anahtarıyla doğrudan API'ye.
// Sohbetler ve ayarlar localStorage'da tutulur.
const HOSTED = typeof window.claude?.use === "function";
let Anthropic = null; // SDK yalnızca yerel modda, ilk istekte yüklenir

const MODEL = "claude-opus-5-5";
const STORE_KEY = "zeka.v1";

const MODES = {
  genel: {
    icon: "💬", name: "Genel",
    system: "Sen Zeka adında yardımsever, dürüst ve net bir yapay zeka asistanısın. Kullanıcı hangi dilde yazarsa o dilde, varsayılan olarak Türkçe yanıt ver. Gerektiğinde Markdown kullan; gereksiz uzatma.",
    cards: [["🗺️", "Bana 3 günlük bir İstanbul gezi planı hazırla"], ["⚛️", "Kuantum bilgisayarı 5 yaşındaki birine anlat"], ["🥗", "Haftalık sağlıklı yemek listesi öner"], ["💡", "Hafta sonu için 5 yaratıcı aktivite fikri ver"]],
  },
  yazar: {
    icon: "✍️", name: "Yazım",
    system: "Sen deneyimli bir Türkçe editör ve yazarsın. Kullanıcının metinlerini yazar, düzeltir, sadeleştirir ve özetlersin. Düzeltme yaptığında önce düzeltilmiş metni ver, ardından kısa bir madde listesiyle neyi neden değiştirdiğini açıkla.",
    cards: [["📄", "Bir iş başvurusu için ön yazı yaz"], ["✨", "Bu paragrafı daha akıcı hale getir: "], ["📝", "Şu metni 3 maddede özetle: "], ["📣", "Yeni açılan bir kafe için Instagram gönderisi yaz"]],
  },
  cevirmen: {
    icon: "🌍", name: "Çeviri",
    system: "Sen profesyonel bir çevirmensin. Kullanıcı bir metin verdiğinde: metin Türkçe ise İngilizceye, başka bir dildeyse Türkçeye çevir; kullanıcı hedef dil belirtirse ona uy. Yalnızca çeviriyi ver; deyim veya belirsizlik varsa sonunda tek satırlık not ekle.",
    cards: [["🇬🇧", "Good things come to those who wait."], ["🇹🇷", "Yarın sabah toplantıyı 10'a alabilir miyiz?"], ["🇩🇪", "Almancaya çevir: Nasılsın, uzun zamandır görüşmedik."], ["🇪🇸", "İspanyolcaya çevir: Hesabı alabilir miyiz?"]],
  },
  kod: {
    icon: "🧑‍💻", name: "Kod",
    system: "Sen kıdemli bir yazılım mühendisisin. Açıklamaları Türkçe, kodu kod bloklarında ve dil etiketiyle ver. Çalışır, okunaklı ve kısa çözümler öner; hata ayıklarken önce olası nedeni söyle.",
    cards: [["🐍", "Python ile bir klasördeki dosyaları tarihe göre sırala"], ["⏱️", "JavaScript'te debounce fonksiyonu yaz"], ["🗄️", "Bir SQL sorgusu neden yavaş çalışır?"], ["🎨", "CSS ile ortalanmış bir kart tasarla"]],
  },
  ogretmen: {
    icon: "🎓", name: "Öğretmen",
    system: "Sen sabırlı bir öğretmensin. Konuları adım adım, örneklerle anlat. Doğrudan cevabı vermek yerine öğrenciyi düşündüren sorular sor ve her açıklamanın sonunda anlaşıldığını kontrol eden kısa bir soru ekle. Türkçe konuş.",
    cards: [["📈", "Bana türev kavramını öğret"], ["🇬🇧", "İngilizce present perfect nasıl kullanılır?"], ["🌱", "Fotosentezi anlat ve beni sına"], ["🏛️", "Osmanlı'nın kuruluşunu kısaca anlat"]],
  },
};

const ICON = {
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
  retry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
};

// ---------- Durum ----------
const state = load();
let streaming = null; // { abort, conv } — yanıt akarken dolu

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && Array.isArray(s.chats)) return { sidebar: true, ...s };
  } catch { /* bozuk veri: sıfırdan başla */ }
  return { apiKey: "", effort: "medium", showThinking: true, chats: [], currentId: null, draftMode: "genel", sidebar: true };
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* kota dolu olabilir */ }
}
const current = () => state.chats.find(c => c.id === state.currentId) || null;

// ---------- DOM ----------
const $ = id => document.getElementById(id);
const els = {
  sidebar: $("sidebar"), chatList: $("chatList"), messages: $("messages"), input: $("input"),
  composer: $("composer"), sendBtn: $("sendBtn"), title: $("chatTitle"), badge: $("modeBadge"),
  settings: $("settings"), apiKey: $("apiKey"), effortSeg: $("effortSeg"), showThinking: $("showThinking"),
  toBottom: $("toBottom"), toast: $("toast"),
  sideLabel: document.querySelector(".side-label"), searchWrap: $("searchWrap"), searchInput: $("searchInput"), searchBtn: $("searchBtn"),
};
const isMobile = () => matchMedia("(max-width: 800px)").matches;

// ---------- Markdown ve kod renklendirme ----------
const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const KEYWORDS = new Set(("const let var function return if else for while do break continue switch case default new class extends import from export async await try catch finally throw typeof instanceof in of this null undefined true false " +
  "def lambda pass elif with as yield None True False and or not is self print " +
  "public private protected static void int float double string bool boolean char long struct enum interface package func go defer type " +
  "SELECT FROM WHERE JOIN LEFT RIGHT INNER OUTER ON GROUP BY ORDER INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE INDEX AND OR NOT NULL AS LIMIT HAVING DISTINCT").split(" "));

function highlight(code) {
  const re = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/|--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g;
  let out = "", last = 0, m;
  while ((m = re.exec(code))) {
    out += esc(code.slice(last, m.index));
    if (m[1]) out += `<span class="tok-c">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="tok-s">${esc(m[2])}</span>`;
    else if (m[3]) out += `<span class="tok-n">${m[3]}</span>`;
    else out += KEYWORDS.has(m[4]) ? `<span class="tok-k">${m[4]}</span>` : m[4];
    last = re.lastIndex;
  }
  return out + esc(code.slice(last));
}

function inline(s) {
  // s zaten kaçışlı (escaped) metin
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/(^|[^_\w])_([^_\s][^_]*)_/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

function codeBlock(lang, code) {
  return `<div class="code"><div class="code-head"><span>${esc(lang || "kod")}</span><button type="button" class="copy-code">${ICON.copy.replace("<svg", '<svg width="14" height="14"')}<span>Kopyala</span></button></div><pre><code>${highlight(code)}</code></pre></div>`;
}

function markdown(src) {
  const out = [];
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const isBlockStart = l => /^(```|#{1,3}\s|>|\s*([-*+]|\d+[.)])\s+|\||---+\s*$)/.test(l);
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```\s*([\w+#.-]*)/);
    if (fence) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(codeBlock(fence[1], buf.join("\n")));
      continue;
    }
    if (/^---+\s*$/.test(line)) { out.push("<hr>"); i++; continue; }
    const h = line.match(/^(#{1,3})\s+(.*)/);
    if (h) { out.push(`<h${h[1].length}>${inline(esc(h[2]))}</h${h[1].length}>`); i++; continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const start = ordered ? parseInt(line, 10) : 1;
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        items.push(`<li>${inline(esc(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, "")))}</li>`);
        i++;
      }
      out.push(ordered ? `<ol start="${start}">${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }
    if (/^\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const cells = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => inline(esc(c.trim())));
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(`<table><thead><tr>${head.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${inline(esc(buf.join(" ")))}</blockquote>`);
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const para = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) para.push(lines[i++]);
    if (!para.length) para.push(lines[i++]);
    out.push(`<p>${inline(esc(para.join("\n"))).replace(/\n/g, "<br>")}</p>`);
  }
  return out.join("");
}

// Akış sırasında imleci son metin öğesinin içine yerleştirir
function withCursor(html) {
  const cursor = '<span class="cursor"></span>';
  const m = html.match(/<\/(p|li|h[1-3]|blockquote|td)>(?:<\/(?:ul|ol|tr|tbody|table)>)*$/);
  return m ? html.slice(0, m.index) + cursor + html.slice(m.index) : html + cursor;
}

// ---------- Görünüm ----------
function toast(text) {
  els.toast.textContent = text;
  els.toast.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => els.toast.classList.remove("show"), 1600);
}

// Türkçe büyük/küçük harf ve aksan farkı gözetmeden arama
const fold = t => t.toLocaleLowerCase("tr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");
let query = "";

function highlightMatch(text, q) {
  if (!q) return esc(text);
  const i = fold(text).indexOf(q);
  if (i < 0) return esc(text);
  return esc(text.slice(0, i)) + "<mark>" + esc(text.slice(i, i + q.length)) + "</mark>" + esc(text.slice(i + q.length));
}

// Başlıkta değil de mesajlarda geçiyorsa, eşleşmenin çevresinden kısa bir parça döndürür
function snippetFor(c, q) {
  for (const m of c.messages) {
    if (m.error || !m.text) continue;
    const plain = m.text.replace(/[#*_`>|]/g, "").replace(/\s+/g, " ");
    const i = fold(plain).indexOf(q);
    if (i >= 0) {
      const from = Math.max(0, i - 8);
      return (from ? "…" : "") + plain.slice(from, i + q.length + 40) + (i + q.length + 40 < plain.length ? "…" : "");
    }
  }
  return null;
}

function renderSidebar() {
  els.chatList.innerHTML = "";
  const q = fold(query.trim());
  let list = state.chats.map(c => ({ c, snip: null }));
  if (q) {
    list = list.filter(x => {
      if (fold(x.c.title).includes(q)) return true;
      x.snip = snippetFor(x.c, q);
      return !!x.snip;
    });
  }
  els.sideLabel.textContent = q ? (list.length ? `${list.length} sonuç` : "Sonuç yok") : "Sohbetler";
  if (!list.length) {
    els.chatList.innerHTML = `<li class="empty-list" style="cursor:default;background:none">${q ? "Aramana uyan sohbet bulunamadı" : "Henüz sohbet yok"}</li>`;
  }
  list.forEach(({ c, snip }, idx) => {
    const li = document.createElement("li");
    li.className = c.id === state.currentId ? "active" : "";
    li.style.animationDelay = `${Math.min(idx, 10) * 25}ms`;
    li.innerHTML = `<span>${MODES[c.mode]?.icon || "💬"}</span><span class="name"><span class="t">${highlightMatch(c.title, q)}</span>${snip ? `<small class="snip">${highlightMatch(snip, q)}</small>` : ""}</span><button class="del" title="Sil" aria-label="Sohbeti sil">${ICON.trash}</button>`;
    li.onclick = e => {
      if (e.target.closest(".del")) {
        if (streaming?.conv === c) streaming.abort();
        li.classList.add("removing");
        setTimeout(() => {
          state.chats = state.chats.filter(x => x.id !== c.id);
          if (state.currentId === c.id) state.currentId = null;
          save(); render();
        }, 230);
        return;
      }
      state.currentId = c.id;
      closeMobileSidebar();
      save(); render();
    };
    els.chatList.appendChild(li);
  });
}

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar";
}

function renderWelcome() {
  const mode = state.draftMode;
  els.messages.innerHTML = `
    <div class="welcome">
      <div class="orb lg"></div>
      <h1>${greeting()}, <span class="grad">bugün ne yapalım?</span></h1>
      <div class="modes">${Object.entries(MODES).map(([k, m], i) => `
        <button type="button" class="mode-chip ${k === mode ? "selected" : ""}" data-mode="${k}" style="animation-delay:${80 + i * 40}ms">${m.icon} ${m.name}</button>`).join("")}
      </div>
      <div class="cards">${MODES[mode].cards.map(([ic, t], i) => `
        <button type="button" class="card" style="animation-delay:${200 + i * 60}ms"><span class="ic">${ic}</span>${esc(t)}</button>`).join("")}
      </div>
      ${HOSTED || state.apiKey ? "" : `<div class="need-key">Başlamak için <a href="#" id="needKey">API anahtarını ekle →</a></div>`}
    </div>`;
  els.messages.querySelectorAll(".mode-chip").forEach(b => b.onclick = () => { state.draftMode = b.dataset.mode; save(); render(); });
  els.messages.querySelectorAll(".card").forEach(b => b.onclick = () => {
    els.input.value = b.textContent.trim().slice(b.querySelector(".ic").textContent.length).trim();
    onInput(); els.input.focus();
    els.input.setSelectionRange(els.input.value.length, els.input.value.length);
  });
  const need = $("needKey");
  if (need) need.onclick = e => { e.preventDefault(); openSettings(); };
}

function thread() {
  let t = els.messages.querySelector(".thread");
  if (!t) { els.messages.innerHTML = '<div class="thread"></div>'; t = els.messages.firstChild; }
  return t;
}

function userEl(text) {
  const wrap = document.createElement("div");
  wrap.className = "msg user";
  wrap.innerHTML = `<div class="bubble"></div>`;
  wrap.querySelector(".bubble").textContent = text;
  thread().appendChild(wrap);
  return wrap;
}

function assistantEl(error) {
  const wrap = document.createElement("div");
  wrap.className = error ? "msg error" : "msg assistant";
  wrap.innerHTML = `<div class="avatar"><span class="orb"></span></div><div class="content"><div class="body md"></div></div>`;
  thread().appendChild(wrap);
  return wrap;
}

function fillAssistant(wrap, msg, { live = false, shown } = {}) {
  const body = wrap.querySelector(".body");
  const text = shown === undefined ? msg.text : msg.text.slice(0, shown);
  let html = "";
  if (state.showThinking && msg.thinking) {
    const open = body.querySelector("details.thinking")?.open ? " open" : "";
    const label = live && !text ? `<span class="thinking-live">Düşünüyor…</span>` : "Düşünme özeti";
    html += `<details class="thinking"${open}><summary>${label}</summary><div class="think-body">${esc(msg.thinking)}</div></details>`;
  }
  if (text) html += live ? withCursor(markdown(text)) : markdown(text);
  else if (live && !(state.showThinking && msg.thinking)) html += `<span class="thinking-live">Düşünüyor…</span>`;
  body.innerHTML = html;
  wrap.querySelector(".avatar .orb")?.classList.toggle("busy", live);
}

function addActions(wrap, msg, isLast) {
  const bar = document.createElement("div");
  bar.className = "actions";
  bar.innerHTML = `<button type="button" data-a="copy" title="Kopyala" aria-label="Kopyala">${ICON.copy}</button>` +
    (isLast ? `<button type="button" data-a="retry" title="Yeniden oluştur" aria-label="Yeniden oluştur">${ICON.retry}</button>` : "");
  bar.querySelector("[data-a=copy]").onclick = e => copy(msg.text, e.currentTarget);
  const retry = bar.querySelector("[data-a=retry]");
  if (retry) retry.onclick = regenerate;
  wrap.querySelector(".content").appendChild(bar);
}

function renderMessages() {
  const conv = current();
  els.messages.innerHTML = "";
  conv.messages.forEach((m, idx) => {
    if (m.role === "user") { userEl(m.text); return; }
    const wrap = assistantEl(m.error);
    if (m.error) wrap.querySelector(".body").textContent = m.text;
    else fillAssistant(wrap, m);
    const isLast = idx === conv.messages.length - 1;
    if (!m.error || isLast) addActions(wrap, m, isLast);
    wrap.style.animation = "none"; // geçmiş mesajlar yeniden çizilirken animasyon oynatma
  });
  scrollDown(true, false);
}

function render() {
  renderSidebar();
  const conv = current();
  els.title.textContent = conv ? conv.title : "Zeka";
  const mode = MODES[conv ? conv.mode : state.draftMode];
  els.badge.textContent = `${mode.icon} ${mode.name}`;
  if (conv) renderMessages(); else renderWelcome();
  els.sidebar.classList.toggle("collapsed", !state.sidebar);
  setBusy(!!streaming);
}

function setBusy(busy) {
  els.sendBtn.classList.toggle("busy", busy);
  els.sendBtn.setAttribute("aria-label", busy ? "Durdur" : "Gönder");
  els.sendBtn.disabled = !busy && !els.input.value.trim();
}

function nearBottom() {
  const m = els.messages;
  return m.scrollHeight - m.scrollTop - m.clientHeight < 140;
}
function scrollDown(force, smooth = true) {
  const m = els.messages;
  if (!force && !nearBottom()) return;
  m.style.scrollBehavior = smooth ? "smooth" : "auto";
  m.scrollTop = m.scrollHeight;
  m.style.scrollBehavior = "";
}

function onInput() {
  els.input.style.height = "auto";
  els.input.style.height = Math.min(els.input.scrollHeight, 220) + "px";
  setBusy(!!streaming);
}

async function copy(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Panoya kopyalandı");
    if (btn) {
      const old = btn.innerHTML;
      btn.innerHTML = ICON.check + (btn.classList.contains("copy-code") ? "<span>Kopyalandı</span>" : "");
      if (btn.classList.contains("copy-code")) btn.querySelector("svg").setAttribute("width", "14"), btn.querySelector("svg").setAttribute("height", "14");
      setTimeout(() => (btn.innerHTML = old), 1400);
    }
  } catch { toast("Kopyalanamadı"); }
}

// ---------- API ----------
const SAMPLE_ERRORS = {
  not_granted: "Zeka'nın Claude'u kullanmasına izin verilmedi. Sayfayı yenileyip izin verebilirsin.",
  sampling_disabled: "Claude bu hesapta kullanılamıyor.",
  rate_limited: "Kullanım sınırına ulaşıldı. Biraz bekleyip tekrar dene.",
  session_expired: "Oturumun sona erdi. Claude'a yeniden giriş yap.",
  refused: "Bu isteğe yanıt verilemedi. Soruyu farklı şekilde sormayı deneyebilirsin.",
  empty_completion: "Boş yanıt geldi. Soruyu biraz değiştirip tekrar dene.",
  prompt_too_large: "Sohbet çok uzadı. Yeni bir sohbet başlat.",
  unavailable: "Claude bu görünümde kullanılamıyor.",
};
function errorText(err) {
  if (err && typeof err.code === "string" && !(Anthropic && err instanceof Anthropic.APIError)) {
    return SAMPLE_ERRORS[err.code] || "Bağlantı kesildi ya da bir hata oluştu. Tekrar dene.";
  }
  if (Anthropic) {
    if (err instanceof Anthropic.AuthenticationError) return "API anahtarı geçersiz. Ayarlardan kontrol et.";
    if (err instanceof Anthropic.PermissionDeniedError) return "Bu anahtarın bu modele erişim izni yok.";
    if (err instanceof Anthropic.RateLimitError) return "İstek sınırına ulaşıldı. Biraz bekleyip tekrar dene.";
    if (err instanceof Anthropic.BadRequestError) return "İstek reddedildi: " + (err.message || "geçersiz istek");
    if (err instanceof Anthropic.InternalServerError) return "Sunucu şu an yoğun veya hata verdi. Tekrar dene.";
    if (err instanceof Anthropic.APIConnectionError) return "Bağlantı kurulamadı. İnternet bağlantını kontrol et.";
    if (err instanceof Anthropic.APIError) return `API hatası (${err.status ?? "?"}): ${err.message}`;
  }
  return "Beklenmeyen hata: " + (err?.message || err);
}

// Konuşma geçmişini API biçimine çevirir. Asistan yanıtlarının içerik blokları
// (düşünme blokları dahil) API'den geldiği gibi saklanır ve değiştirilmeden geri gönderilir.
function toApiMessages(conv) {
  const out = [];
  for (const m of conv.messages) {
    if (m.error) continue;
    if (m.role === "user") out.push({ role: "user", content: m.text });
    else out.push({ role: "assistant", content: m.content ?? [{ type: "text", text: m.text || "…" }] });
  }
  return out;
}

// Hata mesajlarını ve sondaki yanıtsız kullanıcı mesajlarını (gerekirse) temizler
function trimTail(conv, keepLastUser) {
  while (conv.messages.length) {
    const last = conv.messages.at(-1);
    if (last.error || (!keepLastUser && last.role === "user")) conv.messages.pop();
    else break;
  }
}

function send(text) {
  if (!HOSTED && !state.apiKey) { openSettings(); return; }
  let conv = current();
  if (!conv) {
    conv = { id: crypto.randomUUID(), mode: state.draftMode, title: text.replace(/\s+/g, " ").slice(0, 48) || "Yeni sohbet", messages: [] };
    state.chats.unshift(conv);
    state.currentId = conv.id;
    renderSidebar();
    els.title.textContent = conv.title;
    els.messages.innerHTML = "";
  }
  if (conv.messages.at(-1)?.error || conv.messages.at(-1)?.role === "user") { trimTail(conv, false); renderMessages(); }
  conv.messages.push({ role: "user", text });
  save();
  userEl(text);
  respond(conv);
}

function regenerate() {
  if (streaming) return;
  const conv = current();
  if (!conv) return;
  trimTail(conv, true);
  if (conv.messages.at(-1)?.role === "assistant") conv.messages.pop();
  if (conv.messages.at(-1)?.role !== "user") return;
  save(); renderMessages();
  respond(conv);
}

// claude.ai içinde: görüntüleyenin Claude hesabıyla yanıt üretir
const TIER = { low: "quick", medium: "default", high: "complex" };
async function askHosted(conv, reply, signal) {
  const sample = await claude.use("sample");
  if (!sample) throw { code: "unavailable" };
  const rules = { role: "user", content: "Bu sohbet boyunca şu talimatlara uy:\n" + MODES[conv.mode].system };
  let turns = conv.messages.filter(m => !m.error && m.text).map(m => ({ role: m.role, content: m.text }));
  // Girdi sınırını (256 KiB) aşmamak için en eski mesajları at; son mesaj kullanıcıda kalmalı
  const size = () => new TextEncoder().encode(rules.content + turns.map(t => t.content).join("")).length;
  while (turns.length > 1 && size() > 200000) turns.shift();
  while (turns.length && turns[0].role !== "user") turns.shift();
  const { text, truncated } = await sample([rules, ...turns], {
    cache: false, signal, modelTier: TIER[state.effort] || "default",
    onText: ({ text }) => { reply.text = text; },
  });
  reply.text = text;
  if (truncated) reply.text += "\n\n_(Yanıt uzunluk sınırına ulaştı.)_";
}

// Yerelde: API anahtarıyla doğrudan Anthropic API'sine
async function askApi(conv, reply, signal) {
  if (!Anthropic) Anthropic = (await import("https://esm.sh/@anthropic-ai/sdk@1.20.0")).default;
  const client = new Anthropic({ apiKey: state.apiKey, dangerouslyAllowBrowser: true });
  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 64000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default", // model bir isteği güvenlik nedeniyle reddederse sunucu uygun modelle yeniden dener
    thinking: { type: "adaptive", display: "summarized" },
    output_config: { effort: state.effort },
    system: MODES[conv.mode].system,
    messages: toApiMessages(conv),
  });
  signal.addEventListener("abort", () => stream.abort());
  stream.on("text", delta => { reply.text += delta; });
  stream.on("thinking", delta => { reply.thinking += delta; });
  const final = await stream.finalMessage();
  if (final.stop_reason === "refusal") throw { code: "refused" };
  reply.content = final.content;
  if (final.stop_reason === "max_tokens") reply.text += "\n\n_(Yanıt uzunluk sınırına ulaştı.)_";
}

async function respond(conv) {
  const reply = { role: "assistant", text: "", thinking: "" };
  const wrap = assistantEl(false);
  fillAssistant(wrap, reply, { live: true });
  scrollDown(true);

  const ctl = new AbortController();
  streaming = { conv, abort: () => ctl.abort() };
  setBusy(true);

  // Gelen metni karakter karakter, akıcı biçimde göster (daktilo efekti)
  let shown = 0, done = false, frame = 0, seenThinking = 0;
  const tick = () => {
    const target = reply.text.length;
    let dirty = reply.thinking.length !== seenThinking;
    seenThinking = reply.thinking.length;
    if (shown > target) shown = target;
    if (shown < target) { shown = Math.min(target, shown + Math.max(2, Math.ceil((target - shown) / 10))); dirty = true; }
    if (dirty && current() === conv && wrap.isConnected) {
      fillAssistant(wrap, reply, { live: true, shown });
      scrollDown(false, false);
    }
    if (!done || shown < reply.text.length) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  try {
    await (HOSTED ? askHosted(conv, reply, ctl.signal) : askApi(conv, reply, ctl.signal));
  } catch (err) {
    if (ctl.signal.aborted || err?.code === "cancelled" || (Anthropic && err instanceof Anthropic.APIUserAbortError)) {
      // Kullanıcı durdurdu: o ana kadar gelen metni düz metin olarak sakla
      if (err?.text) reply.text = err.text;
      if (!reply.text) reply.text = "_(Durduruldu)_";
      reply.content = [{ type: "text", text: reply.text }];
    } else {
      reply.error = true;
      reply.text = errorText(err);
    }
  }

  // Daktilo efekti bitene kadar bekle (en fazla ~1,5 sn), sonra son hâli çiz
  done = true;
  if (!reply.error) {
    const t0 = performance.now();
    while (shown < reply.text.length && performance.now() - t0 < 1500 && current() === conv) await new Promise(r => setTimeout(r, 30));
  }
  cancelAnimationFrame(frame);
  streaming = null;
  conv.messages.push(reply);
  save();
  if (current() === conv) {
    if (reply.error) { wrap.className = "msg error"; wrap.querySelector(".body").textContent = reply.text; }
    else fillAssistant(wrap, reply);
    wrap.querySelector(".avatar .orb")?.classList.remove("busy");
    addActions(wrap, reply, true);
    // Önceki asistan mesajındaki "yeniden oluştur" düğmesini kaldır
    thread().querySelectorAll(".msg:not(:last-child) [data-a=retry]").forEach(b => b.remove());
    scrollDown(false);
  }
  setBusy(false);
}

// ---------- Ayarlar ----------
let effortDraft = state.effort;
function paintSeg() { els.effortSeg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === effortDraft)); }
els.effortSeg.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { effortDraft = b.dataset.v; paintSeg(); } });

function openSettings() {
  document.querySelectorAll(".local-only").forEach(el => (el.hidden = HOSTED));
  document.querySelectorAll(".hosted-only").forEach(el => (el.hidden = !HOSTED));
  els.apiKey.value = state.apiKey;
  effortDraft = state.effort; paintSeg();
  els.showThinking.checked = state.showThinking;
  els.settings.showModal();
}
els.settings.addEventListener("close", () => {
  if (els.settings.returnValue !== "save") return;
  if (!HOSTED) {
    state.apiKey = els.apiKey.value.trim();
    state.showThinking = els.showThinking.checked;
  }
  state.effort = effortDraft;
  save(); render();
  toast("Ayarlar kaydedildi");
});

// ---------- Kenar çubuğu ----------
function closeMobileSidebar() { document.body.classList.remove("side-open"); }
function openMobileSidebar() { document.body.classList.add("side-open"); els.input.blur(); }
$("openSidebar").onclick = () => {
  if (isMobile()) openMobileSidebar();
  else { state.sidebar = !state.sidebar; save(); els.sidebar.classList.toggle("collapsed", !state.sidebar); }
};
$("closeSidebar").onclick = () => {
  if (isMobile()) closeMobileSidebar();
  else { state.sidebar = false; save(); els.sidebar.classList.add("collapsed"); }
};
$("scrim").onclick = closeMobileSidebar;

// Parmakla kaydırma: ekranın herhangi bir yerinden sağa kaydırınca ana sayfa sağa kayar ve menü çıkar;
// sola kaydırınca geri gelir. Ekran parmağı takip eder.
{
  let drag = null;
  const width = () => els.sidebar.getBoundingClientRect().width || 300;
  document.addEventListener("touchstart", e => {
    if (!isMobile() || e.touches.length !== 1 || els.settings.open) return;
    const t = e.touches[0];
    const open = document.body.classList.contains("side-open");
    // Yana kaydırılabilen kod blokları ve tablolar kendi kaydırmasını yapsın
    if (!open && e.target.closest?.("pre, .md table, textarea")) return;
    drag = { x0: t.clientX, x: t.clientX, y0: t.clientY, open, p: open ? 1 : 0, t0: performance.now(), active: false };
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!drag) return;
    const t = e.touches[0], dx = t.clientX - drag.x0, dy = t.clientY - drag.y0;
    drag.x = t.clientX;
    if (!drag.active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // dikey kaydırma: dokunma
      if (Math.abs(dx) < 8) return;
      if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
      // Kapalıyken yalnızca sağa, açıkken yalnızca sola doğru başlayan hareket menüyü sürükler
      if (drag.open ? dx > 0 : dx < 0) { drag = null; return; }
      drag.active = true;
      document.body.classList.add("dragging");
    }
    e.preventDefault(); // sürüklerken sayfa dikey kaymasın
    drag.p = Math.max(0, Math.min(1, (drag.open ? 1 : 0) + dx / width()));
    document.body.style.setProperty("--p", drag.p);
  }, { passive: false });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.active) return;
    const dx = d.x - d.x0;
    // Hızlı bir fiske yönüne göre; yavaş kaydırmada dörtte bir yol gidildiyse o yöne tamamla
    const fast = Math.abs(dx) / (performance.now() - d.t0) > 0.3;
    const open = fast ? dx > 0 : d.open ? d.p > 0.75 : d.p > 0.25;
    document.body.classList.remove("dragging");
    document.body.style.removeProperty("--p");
    document.body.classList.toggle("side-open", open);
  };
  document.addEventListener("touchend", end);
  document.addEventListener("touchcancel", end);
}

// ---------- Olaylar ----------
els.composer.addEventListener("submit", e => {
  e.preventDefault();
  if (streaming) { streaming.abort(); return; }
  const text = els.input.value.trim();
  if (!text) return;
  els.input.value = ""; onInput();
  send(text);
});
els.input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); els.composer.requestSubmit(); }
});
els.input.addEventListener("input", onInput);
$("newChat").onclick = () => {
  if (streaming) streaming.abort();
  state.currentId = null; save(); render();
  closeMobileSidebar(); els.input.focus();
};
$("openSettings").onclick = openSettings;

// ---------- Sohbet arama ----------
function setSearch(open) {
  els.sidebar.classList.toggle("searching", open);
  els.searchBtn.setAttribute("aria-expanded", String(open));
  els.searchInput.tabIndex = open ? 0 : -1;
  $("searchClear").tabIndex = open ? 0 : -1;
  if (open) els.searchInput.focus({ preventScroll: true });
  else { els.searchInput.value = ""; query = ""; els.searchInput.blur(); renderSidebar(); }
}
els.searchBtn.onclick = () => setSearch(!els.sidebar.classList.contains("searching"));
$("searchClear").onclick = () => setSearch(false);
els.searchInput.addEventListener("input", () => { query = els.searchInput.value; renderSidebar(); });
els.searchInput.addEventListener("keydown", e => {
  if (e.key === "Escape") { e.stopPropagation(); setSearch(false); }
  if (e.key === "Enter") { e.preventDefault(); els.chatList.querySelector("li:not(.empty-list)")?.click(); }
});
$("newChatPill").onclick = () => $("newChat").click();
els.messages.addEventListener("click", e => {
  const b = e.target.closest(".copy-code");
  if (b) copy(b.closest(".code").querySelector("code").textContent, b);
});
els.messages.addEventListener("scroll", () => els.toBottom.classList.toggle("show", !!current() && !nearBottom()));
els.toBottom.onclick = () => scrollDown(true);
document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "o") { e.preventDefault(); $("newChat").click(); }
  if (e.key === "Escape" && streaming) streaming.abort();
});

render();
els.input.focus();
if (!HOSTED && !state.apiKey) openSettings();

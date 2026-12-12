// Zeka: tarayıcıda çalışan, Claude ile konuşan Türkçe yapay zeka asistanı.
// Sohbetler ve ayarlar localStorage'da tutulur; istekler Anthropic SDK ile doğrudan API'ye gider.
import Anthropic from "https://esm.sh/@anthropic-ai/sdk@1.20.0";

const MODEL = "claude-opus-5-5";
const STORE_KEY = "zeka.v1";

const MODES = {
  genel: {
    icon: "💬", name: "Genel asistan", desc: "Her konuda soru-cevap",
    system: "Sen Zeka adında yardımsever, dürüst ve net bir yapay zeka asistanısın. Kullanıcı hangi dilde yazarsa o dilde, varsayılan olarak Türkçe yanıt ver. Gerektiğinde Markdown kullan; gereksiz uzatma.",
    suggestions: ["Bana 3 günlük bir İstanbul gezi planı hazırla", "Kuantum bilgisayarı 5 yaşındaki birine anlat", "Haftalık sağlıklı yemek listesi öner"],
  },
  yazar: {
    icon: "✍️", name: "Yazım yardımcısı", desc: "Metin yazma, düzeltme, özetleme",
    system: "Sen deneyimli bir Türkçe editör ve yazarsın. Kullanıcının metinlerini yazar, düzeltir, sadeleştirir ve özetlersin. Düzeltme yaptığında önce düzeltilmiş metni ver, ardından kısa bir madde listesiyle neyi neden değiştirdiğini açıkla.",
    suggestions: ["Bir iş başvurusu için ön yazı yaz", "Bu paragrafı daha akıcı hale getir:", "Şu metni 3 maddede özetle:"],
  },
  cevirmen: {
    icon: "🌍", name: "Çevirmen", desc: "Diller arası doğal çeviri",
    system: "Sen profesyonel bir çevirmensin. Kullanıcı bir metin verdiğinde: metin Türkçe ise İngilizceye, başka bir dildeyse Türkçeye çevir; kullanıcı hedef dil belirtirse ona uy. Yalnızca çeviriyi ver; deyim veya belirsizlik varsa sonunda tek satırlık not ekle.",
    suggestions: ["Good things come to those who wait.", "Yarın sabah toplantıyı 10'a alabilir miyiz?", "Almancaya çevir: Nasılsın, uzun zamandır görüşmedik."],
  },
  kod: {
    icon: "🧑‍💻", name: "Kod yardımcısı", desc: "Kod yazma, hata ayıklama",
    system: "Sen kıdemli bir yazılım mühendisisin. Açıklamaları Türkçe, kodu kod bloklarında ve dil etiketiyle ver. Çalışır, okunaklı ve kısa çözümler öner; hata ayıklarken önce olası nedeni söyle.",
    suggestions: ["Python ile bir klasördeki dosyaları tarihe göre sırala", "JavaScript'te debounce fonksiyonu yaz", "Bu SQL sorgusu neden yavaş olabilir?"],
  },
  ogretmen: {
    icon: "🎓", name: "Öğretmen", desc: "Adım adım öğretir, soru sorar",
    system: "Sen sabırlı bir öğretmensin. Konuları adım adım, örneklerle anlat. Doğrudan cevabı vermek yerine öğrenciyi düşündüren sorular sor ve her açıklamanın sonunda anlaşıldığını kontrol eden kısa bir soru ekle. Türkçe konuş.",
    suggestions: ["Bana türev kavramını öğret", "İngilizce present perfect nasıl kullanılır?", "Fotosentezi anlat ve beni sına"],
  },
};

// ---------- Durum ----------
const state = load();
let streaming = null; // { stream, conv } — yanıt akarken dolu

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && Array.isArray(s.chats)) return s;
  } catch { /* bozuk veri: sıfırdan başla */ }
  return { apiKey: "", effort: "medium", showThinking: true, chats: [], currentId: null, draftMode: "genel" };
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
  settings: $("settings"), apiKey: $("apiKey"), effort: $("effort"), showThinking: $("showThinking"),
};

// ---------- Güvenli, küçük Markdown dönüştürücü ----------
const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function inline(s) {
  // s zaten kaçışlı (escaped) metin
  return s
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}

function markdown(src) {
  const out = [];
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```\s*([\w+-]*)/);
    if (fence) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><button class="copy-code" type="button">Kopyala</button><code>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)/);
    if (h) { out.push(`<h${h[1].length}>${inline(esc(h[2]))}</h${h[1].length}>`); i++; continue; }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        items.push(`<li>${inline(esc(lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, "")))}</li>`);
        i++;
      }
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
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
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,3}\s|>|\s*([-*+]|\d+[.)])\s+|\|)/.test(lines[i])) para.push(lines[i++]);
    if (!para.length) para.push(lines[i++]);
    out.push(`<p>${inline(esc(para.join("\n"))).replace(/\n/g, "<br>")}</p>`);
  }
  return out.join("");
}

// ---------- Görünüm ----------
function renderSidebar() {
  els.chatList.innerHTML = "";
  for (const c of state.chats) {
    const li = document.createElement("li");
    li.className = c.id === state.currentId ? "active" : "";
    li.innerHTML = `<span>${MODES[c.mode]?.icon || "💬"}</span><span class="name"></span><button class="del" title="Sil" aria-label="Sohbeti sil">✕</button>`;
    li.querySelector(".name").textContent = c.title;
    li.onclick = e => {
      if (e.target.closest(".del")) {
        if (!confirm("Bu sohbet silinsin mi?")) return;
        state.chats = state.chats.filter(x => x.id !== c.id);
        if (state.currentId === c.id) state.currentId = null;
      } else {
        state.currentId = c.id;
      }
      els.sidebar.classList.remove("open");
      save(); render();
    };
    els.chatList.appendChild(li);
  }
}

function renderWelcome() {
  const mode = state.draftMode;
  els.messages.innerHTML = `
    <div class="welcome">
      <h1>Merhaba! Ben Zeka ✨</h1>
      <p>Bir mod seç ve yazmaya başla.</p>
      <div class="modes">${Object.entries(MODES).map(([k, m]) => `
        <button type="button" class="mode-card ${k === mode ? "selected" : ""}" data-mode="${k}">
          <b>${m.icon} ${m.name}</b><small>${m.desc}</small>
        </button>`).join("")}
      </div>
      <div class="suggestions">${MODES[mode].suggestions.map(s => `<button type="button">${esc(s)}</button>`).join("")}</div>
      ${state.apiKey ? "" : `<p style="margin-top:22px">Başlamak için <a href="#" id="needKey">API anahtarını ekle</a>.</p>`}
    </div>`;
  els.messages.querySelectorAll(".mode-card").forEach(b => b.onclick = () => { state.draftMode = b.dataset.mode; save(); render(); });
  els.messages.querySelectorAll(".suggestions button").forEach(b => b.onclick = () => { els.input.value = b.textContent; autosize(); els.input.focus(); });
  const need = $("needKey");
  if (need) need.onclick = e => { e.preventDefault(); openSettings(); };
}

function messageEl(role) {
  const wrap = document.createElement("div");
  wrap.className = `msg ${role}`;
  wrap.innerHTML = `<div class="bubble"></div>`;
  els.messages.appendChild(wrap);
  return wrap.querySelector(".bubble");
}

function fillAssistant(bubble, msg) {
  const thinking = state.showThinking && msg.thinking
    ? `<details class="thinking"><summary>💭 Düşünme özeti</summary><div>${esc(msg.thinking)}</div></details>` : "";
  bubble.innerHTML = thinking + (msg.text ? markdown(msg.text) : `<div class="typing"><span></span><span></span><span></span></div>`);
}

function addActions(bubble, msg) {
  const bar = document.createElement("div");
  bar.className = "actions";
  bar.innerHTML = `<button type="button" data-a="copy">📋 Kopyala</button>`;
  bar.querySelector("[data-a=copy]").onclick = e => copy(msg.text, e.target);
  bubble.appendChild(bar);
}

function renderMessages() {
  const conv = current();
  els.messages.innerHTML = "";
  for (const m of conv.messages) {
    const bubble = messageEl(m.role === "user" ? "user" : m.error ? "error" : "assistant");
    if (m.role === "user") bubble.textContent = m.text;
    else if (m.error) bubble.textContent = m.text;
    else { fillAssistant(bubble, m); addActions(bubble, m); }
  }
  scrollDown(true);
}

function render() {
  renderSidebar();
  const conv = current();
  els.title.textContent = conv ? conv.title : "Yeni sohbet";
  const mode = MODES[conv ? conv.mode : state.draftMode];
  els.badge.textContent = `${mode.icon} ${mode.name}`;
  if (conv) renderMessages(); else renderWelcome();
  setBusy(!!streaming);
}

function setBusy(busy) {
  els.sendBtn.textContent = busy ? "Durdur" : "Gönder";
  els.sendBtn.className = busy ? "btn stop" : "btn primary";
}

function scrollDown(force) {
  const m = els.messages;
  if (force || m.scrollHeight - m.scrollTop - m.clientHeight < 120) m.scrollTop = m.scrollHeight;
}

function autosize() {
  els.input.style.height = "auto";
  els.input.style.height = Math.min(els.input.scrollHeight, 200) + "px";
}

async function copy(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent; btn.textContent = "✓ Kopyalandı";
    setTimeout(() => (btn.textContent = old), 1200);
  } catch { /* pano izni yok */ }
}

// ---------- API ----------
function errorText(err) {
  if (err instanceof Anthropic.AuthenticationError) return "API anahtarı geçersiz. Ayarlardan kontrol et.";
  if (err instanceof Anthropic.PermissionDeniedError) return "Bu anahtarın bu modele erişim izni yok.";
  if (err instanceof Anthropic.RateLimitError) return "İstek sınırına ulaşıldı. Biraz bekleyip tekrar dene.";
  if (err instanceof Anthropic.BadRequestError) return "İstek reddedildi: " + (err.message || "geçersiz istek");
  if (err instanceof Anthropic.InternalServerError) return "Sunucu şu an yoğun veya hata verdi. Tekrar dene.";
  if (err instanceof Anthropic.APIConnectionError) return "Bağlantı kurulamadı. İnternet bağlantını kontrol et.";
  if (err instanceof Anthropic.APIError) return `API hatası (${err.status ?? "?"}): ${err.message}`;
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

async function send(text) {
  if (!state.apiKey) { openSettings(); return; }
  let conv = current();
  if (!conv) {
    conv = { id: crypto.randomUUID(), mode: state.draftMode, title: text.slice(0, 48) || "Yeni sohbet", messages: [] };
    state.chats.unshift(conv);
    state.currentId = conv.id;
  }
  // Önceki istek hata verdiyse, art arda iki kullanıcı mesajı oluşmasın diye hatayı ve yanıtsız kalan mesajı temizle
  while (conv.messages.length && (conv.messages.at(-1).error || conv.messages.at(-1).role === "user")) conv.messages.pop();
  conv.messages.push({ role: "user", text });
  save(); render();

  const reply = { role: "assistant", text: "", thinking: "" };
  const bubble = messageEl("assistant");
  fillAssistant(bubble, reply);
  scrollDown(true);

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
  streaming = { stream, conv };
  setBusy(true);

  let frame = 0;
  const paint = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => { fillAssistant(bubble, reply); scrollDown(); });
  };
  stream.on("text", delta => { reply.text += delta; paint(); });
  stream.on("thinking", delta => { reply.thinking += delta; paint(); });

  try {
    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      reply.error = true;
      reply.text = "Bu isteğe yanıt verilemedi. Soruyu farklı şekilde sormayı deneyebilirsin.";
    } else {
      reply.content = final.content;
      if (final.stop_reason === "max_tokens") reply.text += "\n\n_(Yanıt uzunluk sınırına ulaştı.)_";
    }
  } catch (err) {
    if (stream.aborted || err instanceof Anthropic.APIUserAbortError) {
      // Kullanıcı durdurdu: o ana kadar gelen metni düz metin olarak sakla
      if (!reply.text) reply.text = "_(Durduruldu)_";
      reply.content = [{ type: "text", text: reply.text }];
    } else {
      reply.error = true;
      reply.text = errorText(err);
    }
  } finally {
    cancelAnimationFrame(frame);
    streaming = null;
    conv.messages.push(reply);
    save();
    if (current() === conv) render(); else renderSidebar();
    setBusy(false);
  }
}

// ---------- Ayarlar ----------
function openSettings() {
  els.apiKey.value = state.apiKey;
  els.effort.value = state.effort;
  els.showThinking.checked = state.showThinking;
  els.settings.showModal();
}
els.settings.addEventListener("close", () => {
  if (els.settings.returnValue !== "save") return;
  state.apiKey = els.apiKey.value.trim();
  state.effort = els.effort.value;
  state.showThinking = els.showThinking.checked;
  save(); render();
});

// ---------- Olaylar ----------
els.composer.addEventListener("submit", e => {
  e.preventDefault();
  if (streaming) { streaming.stream.abort(); return; }
  const text = els.input.value.trim();
  if (!text) return;
  els.input.value = ""; autosize();
  send(text);
});
els.input.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); els.composer.requestSubmit(); }
});
els.input.addEventListener("input", autosize);
$("newChat").onclick = () => {
  if (streaming) streaming.stream.abort();
  state.currentId = null; save(); render();
  els.sidebar.classList.remove("open"); els.input.focus();
};
$("openSettings").onclick = openSettings;
$("toggleSidebar").onclick = () => els.sidebar.classList.toggle("open");
els.messages.addEventListener("click", e => {
  const b = e.target.closest(".copy-code");
  if (b) copy(b.nextElementSibling.textContent, b);
});

render();
if (!state.apiKey) openSettings();

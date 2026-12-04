'use strict';
/* =========================================================
   OmniFlow — mesajlaşma uygulaması (tarayıcıda çalışır)
   ========================================================= */

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;

/* ---------- İkonlar ---------- */
const P = {
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="3"/><path d="m16 10 6-3v10l-6-3z"/>',
  videooff: '<rect x="2" y="6" width="14" height="12" rx="3"/><path d="m16 10 6-3v10l-6-3zM2 2l20 20"/>',
  status: '<circle cx="12" cy="12" r="9" stroke-dasharray="3.5 2.6"/><circle cx="12" cy="12" r="4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.1a4 4 0 0 1 0 7.8M22 21a7 7 0 0 0-4-6.3"/>',
  userplus: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  pin: '<path d="M12 17v5M9 3h6l-1 6 4 4H6l4-4z"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  more: '<circle cx="12" cy="5" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="12" cy="19" r=".8"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5"/>',
  micoff: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M3 3l18 18"/>',
  flip: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  speaker: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  dcheck: '<path d="M17 6 6.5 16.5 2 12M22 7l-9.5 9.5L11 15"/>',
  callin: '<path d="M17 7 7 17M7 8v9h9"/>',
  callout: '<path d="M7 17 17 7M8 7h9v9"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  text: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
};
const ic = (n, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}">${P[n] || ''}</svg>`;

/* ---------- Örnek veri ---------- */
const COLORS = ['#e5252a', '#ff7a45', '#f5a524', '#22c55e', '#14b8a6', '#3b82f6', '#8b5cf6', '#ec4899'];
function svgImg(emoji, c1, c2) {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="600" height="600" fill="url(#g)"/><text x="300" y="370" font-size="240" text-anchor="middle">${emoji}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
}
function seedStatuses(now) {
  return [
    { id: uid(), cid: 'c1', text: 'Güzel bir gün ☀️', bg: '#e5252a', t: now - 2 * HOUR },
    { id: uid(), cid: 'c4', img: svgImg('🏔️', '#3b82f6', '#14b8a6'), text: 'Hafta sonu kaçamağı', t: now - 5 * HOUR },
    { id: uid(), cid: 'c7', text: 'Yeni işime başladım 🎉', bg: '#8b5cf6', t: now - 7 * HOUR },
    { id: uid(), cid: 'c8', text: 'Kahve molası ☕', bg: '#f5a524', t: now - 9 * HOUR },
    { id: uid(), cid: 'c8', img: svgImg('🌆', '#ff7a45', '#8b5cf6'), t: now - 8 * HOUR },
  ];
}
function seed() {
  const now = Date.now();
  const names = ['Ayşe Yılmaz', 'Mehmet Kaya', 'Zeynep Demir', 'Can Öztürk', 'Elif Şahin', 'Burak Arslan', 'Selin Koç', 'Emre Aydın'];
  const contacts = names.map((n, i) => ({
    id: 'c' + (i + 1), name: n, phone: '+90 5' + (30 + i) + ' ' + (100 + i * 37) + ' ' + (10 + i * 7) + ' ' + (20 + i * 3),
    color: COLORS[i % COLORS.length], about: ['Müsait', 'Meşgul', 'Sadece acil aramalar', 'Spor salonunda 💪', 'Merhaba! OmniFlow kullanıyorum.'][i % 5],
    fav: i === 0 || i === 3, online: i % 3 === 0,
  }));
  contacts.push({ id: 'g1', name: 'Aile 🏡', group: true, members: ['c1', 'c2', 'c5'], color: '#22c55e', about: 'Aile grubu' });
  contacts.push({ id: 'g2', name: 'Proje Ekibi', group: true, members: ['c3', 'c6', 'c7', 'c8'], color: '#3b82f6', about: 'Sprint 12' });
  const m = (from, text, ago, extra = {}) => ({ id: uid(), from, text, t: now - ago, ...extra });
  const chats = {
    c1: { pinned: true, unread: 2, msgs: [m('them', 'Selam! Akşam ne yapıyorsun?', 3 * HOUR), m('me', 'Henüz bir planım yok, sen?', 2.9 * HOUR),
      m('them', 'Şu yeni açılan yere gidelim mi?', 30 * MIN, { img: svgImg('🍕', '#ff7a45', '#e5252a') }), m('them', 'Pizzaları efsaneymiş 😋', 29 * MIN, { star: true })] },
    c2: { unread: 0, msgs: [m('me', 'Toplantı notlarını gönderdim', DAY + 2 * HOUR), m('them', 'Teşekkürler, bakıyorum 👍', DAY + HOUR)] },
    c3: { unread: 1, msgs: [m('them', 'Sunum dosyası hazır mı?', 50 * MIN)] },
    c4: { unread: 0, msgs: [m('them', 'Tatil fotoğrafları', 2 * DAY, { img: svgImg('🏖️', '#14b8a6', '#3b82f6'), star: true }),
      m('them', 'Adres: Kordon boyu no:12, saat 19:00', 2 * DAY - 10 * MIN, { star: true }), m('me', 'Harika görünüyor!', 2 * DAY - 5 * MIN)] },
    c5: { unread: 0, msgs: [m('them', 'Doğum günün kutlu olsun! 🎂', 4 * DAY, { img: svgImg('🎉', '#ec4899', '#8b5cf6') })] },
    g1: { unread: 3, msgs: [m('them', 'Pazar kahvaltısı bizde!', 2 * HOUR, { author: 'c2' }), m('them', 'Ben börek getiririm', 1.5 * HOUR, { author: 'c5' }),
      m('them', 'Saat 10 uygun mu?', HOUR, { author: 'c1' })] },
    g2: { unread: 0, msgs: [m('them', 'Yarın 10:00 daily', 5 * HOUR, { author: 'c3' }), m('me', 'Tamamdır', 4.8 * HOUR)] },
  };
  const calls = [
    { id: uid(), cid: 'c1', type: 'video', dir: 'in', t: now - 4 * HOUR, dur: 754 },
    { id: uid(), cid: 'c3', type: 'voice', dir: 'missed', t: now - 6 * HOUR, dur: 0 },
    { id: uid(), cid: 'c2', type: 'voice', dir: 'out', t: now - DAY - 3 * HOUR, dur: 192 },
    { id: uid(), cid: 'c6', type: 'video', dir: 'out', t: now - 2 * DAY, dur: 1310 },
  ];
  return {
    v: 1,
    me: { name: 'Ben', about: 'OmniFlow kullanıyorum', phone: '', photo: '' },
    contacts, chats, calls, statuses: seedStatuses(now), seen: {},
  };
}

/* ---------- Durum (kalıcı) ---------- */
const KEY = 'omniflow-v1';
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
if (!S || S.v !== 1) S = seed();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { toast('Depolama dolu: bazı görselleri silmeyi dene'); }
}
// 24 saati geçen durumları temizle; kişilerin durumu kalmadıysa örnekleri yenile
(function pruneStatuses() {
  const now = Date.now();
  S.statuses = S.statuses.filter(s => now - s.t < DAY);
  if (!S.noDemo && !S.statuses.some(s => s.cid !== 'me')) S.statuses.push(...seedStatuses(now));
})();

const contact = id => id === 'me' ? { id: 'me', name: S.me.name || 'Ben', photo: S.me.photo, color: '#e5252a' } : S.contacts.find(c => c.id === id);
const chatOf = id => (S.chats[id] ||= { unread: 0, msgs: [] });
const lastMsg = id => { const c = S.chats[id]; return c && c.msgs[c.msgs.length - 1]; };
const initials = n => (n || '?').replace(/[^\p{L}\p{N} ]/gu, '').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';

function avatar(c, cls = '') {
  if (!c) return `<div class="av ${cls}">?</div>`;
  const online = c.online && !c.group ? ' online' : '';
  if (c.photo) return `<div class="av ${cls}${online}" style="background-image:url('${c.photo}')"></div>`;
  const inner = c.group ? ic('users') : esc(initials(c.name));
  return `<div class="av ${cls}${online}" style="background:linear-gradient(135deg, ${c.color || '#555'}, ${shade(c.color || '#555')})">${inner}</div>`;
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.round(v * .55));
  return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join('');
}
function fmtTime(t) {
  const d = new Date(t), now = new Date();
  const sameDay = (a, b) => a.toDateString() === b.toDateString();
  if (sameDay(d, now)) return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const y = new Date(now); y.setDate(y.getDate() - 1);
  if (sameDay(d, y)) return 'Dün';
  if (now - d < 6 * DAY) return d.toLocaleDateString('tr-TR', { weekday: 'long' });
  return d.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: '2-digit' });
}
const clock = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const fmtDur = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const ago = t => { const m = Math.round((Date.now() - t) / MIN); return m < 1 ? 'Az önce' : m < 60 ? `${m} dk önce` : `${Math.floor(m / 60)} sa önce`; };

let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2400);
}

/* =========================================================
   Kayan + sürüklenebilir belirteçli sekme çubuğu
   ========================================================= */
function Tabs(el, items, opts = {}) {
  el.classList.add('tabs');
  el.innerHTML = items.map((it, i) =>
    `<button type="button" data-i="${i}" aria-label="${esc(it.label)}">${it.icon ? ic(it.icon) : ''}<span>${esc(it.label)}</span>${it.badge ? '<i class="badge" hidden></i>' : ''}</button>`
  ).join('') + '<div class="ind" aria-hidden="true"></div>';
  const btns = [...el.querySelectorAll(':scope > button')];
  const ind = el.querySelector('.ind');
  let cur = opts.active || 0, drag = null, lastX = 0, suppress = false;

  const geo = () => {
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    return { pad, w: (el.clientWidth - pad * 2) / items.length };
  };
  const place = x => { lastX = x; ind.style.transform = `translateX(${x}px)`; };
  const mark = i => btns.forEach((b, j) => b.classList.toggle('on', j === i));
  function layout() { const { pad, w } = geo(); if (!w) return; ind.style.width = w + 'px'; place(pad + cur * w); }
  function select(i, fire = true) { cur = i; mark(i); layout(); if (fire && opts.onSelect) opts.onSelect(i); }

  btns.forEach((b, i) => b.addEventListener('click', () => { if (suppress) return; select(i); }));

  el.addEventListener('pointerdown', e => {
    const r = ind.getBoundingClientRect();
    if (e.clientX < r.left - 4 || e.clientX > r.right + 4) return;  // yalnızca belirteçten tutunca sürükle
    drag = { sx: e.clientX, ox: e.clientX - r.left, moved: false, id: e.pointerId };
  });
  el.addEventListener('pointermove', e => {
    if (!drag) return;
    if (!drag.moved) {
      if (Math.abs(e.clientX - drag.sx) < 5) return;
      drag.moved = true; el.classList.add('dragging');
      try { el.setPointerCapture(drag.id); } catch {}
    }
    const { pad, w } = geo(), er = el.getBoundingClientRect();
    const x = Math.max(pad, Math.min(pad + w * (items.length - 1), e.clientX - er.left - el.clientLeft - drag.ox));
    place(x); mark(Math.round((x - pad) / w));
  });
  const end = () => {
    if (!drag) return;
    const d = drag; drag = null;
    if (!d.moved) return;
    el.classList.remove('dragging');
    suppress = true; setTimeout(() => { suppress = false; }, 60);
    const { pad, w } = geo();
    select(Math.max(0, Math.min(items.length - 1, Math.round((lastX - pad) / w))));
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  if ('ResizeObserver' in window) new ResizeObserver(layout).observe(el);
  window.addEventListener('resize', layout);
  select(cur, false);

  return {
    select, layout, get index() { return cur; },
    badge(i, n) { const b = btns[i].querySelector('.badge'); if (!b) return; b.hidden = !n; b.textContent = n > 99 ? '99+' : n; },
  };
}

/* =========================================================
   Katman (overlay) yönetimi + geri tuşu
   ========================================================= */
const layers = [];
function pushLayer(close) { layers.push(close); history.pushState({ of: layers.length }, ''); }
function back() { if (layers.length) history.back(); }
window.addEventListener('popstate', () => { const close = layers.pop(); if (close) close(); });
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if ($('#sheet-bg').classList.contains('open')) closeSheet(); else back();
});

/* ---------- Alt sayfa (sheet) ---------- */
function openSheet(html, bind) {
  const sh = $('#sheet'); sh.innerHTML = html; $('#sheet-bg').classList.add('open');
  if (bind) bind(sh);
}
function ask(msg, ok = 'Sil') {
  return new Promise(res => openSheet(`<h3>${esc(msg)}</h3><button class="btn" data-y>${esc(ok)}</button><button class="btn ghost" data-n>Vazgeç</button>`, sh => {
    sh.onclick = e => {
      if (e.target.closest('[data-y]')) { closeSheet(); res(true); }
      else if (e.target.closest('[data-n]')) { closeSheet(); res(false); }
    };
  }));
}
function closeSheet() { $('#sheet-bg').classList.remove('open'); }
$('#sheet-bg').addEventListener('click', e => { if (e.target.id === 'sheet-bg') closeSheet(); });

/* ---------- Görsel okuma / küçültme ---------- */
function pickFile(input) {
  return new Promise(res => {
    input.value = '';
    input.onchange = () => res(input.files[0] || null);
    input.click();
  });
}
function resizeImage(file, max = 1080, q = .82) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onerror = rej;
    r.onload = () => {
      const img = new Image();
      img.onerror = rej;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        res(c.toDataURL('image/jpeg', q));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
function lightbox(src) {
  const d = document.createElement('div'); d.className = 'lightbox';
  d.innerHTML = `<img src="${src}" alt="">`; d.onclick = () => d.remove();
  document.body.appendChild(d);
}

/* =========================================================
   Ana navigasyon
   ========================================================= */
const PAGES = ['status', 'calls', 'chats', 'profile'];
const nav = Tabs($('#nav'), [
  { label: 'Durum', icon: 'status' },
  { label: 'Aramalar', icon: 'phone' },
  { label: 'Sohbetler', icon: 'chat', badge: true },
  { label: 'Profil', icon: 'user' },
], {
  active: 2,
  onSelect(i) {
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === 'page-' + PAGES[i]));
    renderPage(PAGES[i]);
  },
});
function renderPage(p) {
  ({ chats: renderChats, calls: renderCalls, status: renderStatus, profile: renderProfile })[p]();
}
function updateBadge() {
  nav.badge(2, Object.values(S.chats).filter(c => c.unread > 0).length);
}

/* =========================================================
   Sohbetler
   ========================================================= */
let segPrev = 0;
const seg = Tabs($('#seg'), [{ label: 'Tümü' }, { label: 'Favoriler' }, { label: 'Gruplar' }], {
  active: 0,
  onSelect(i) {
    if (i === 1) { openFavorites(); return; }
    segPrev = i; renderChats();
  },
});
$('#search').addEventListener('input', renderChats);

function renderChats() {
  renderBanner();
  const q = $('#search').value.trim().toLocaleLowerCase('tr');
  let list = S.contacts.filter(c => S.chats[c.id] && S.chats[c.id].msgs.length);
  if (segPrev === 2) list = list.filter(c => c.group);
  if (q) list = list.filter(c => c.name.toLocaleLowerCase('tr').includes(q) || (lastMsg(c.id)?.text || '').toLocaleLowerCase('tr').includes(q));
  list.sort((a, b) => (!!S.chats[b.id].pinned - !!S.chats[a.id].pinned) || (lastMsg(b.id).t - lastMsg(a.id).t));
  const ul = $('#chat-list');
  if (!list.length) {
    ul.innerHTML = `<li class="empty">${ic('chat')}${q ? 'Sonuç bulunamadı.' : segPrev === 2 ? 'Henüz grup yok.<br>Artı butonundan yeni grup kurabilirsin.' : 'Henüz sohbet yok.<br>Artı butonuna basıp bir kişi seç.'}</li>`;
  } else {
    ul.innerHTML = list.map(c => {
      const ch = S.chats[c.id], m = lastMsg(c.id);
      const author = m.from === 'me' ? `${ic(m.read === false ? 'check' : 'dcheck', 'mini')}` : (c.group && m.author ? esc((contact(m.author)?.name || '').split(' ')[0]) + ': ' : '');
      const body = m.img && !m.text ? `${ic('img', 'mini')} Fotoğraf` : esc(m.text);
      return `<li class="item" data-id="${c.id}">${avatar(c)}
        <div class="mid"><div class="name">${esc(c.name)}${c.fav ? ic('star', 'mini star') : ''}</div><div class="sub">${author}${m.img && m.text ? ic('img', 'mini') : ''}${body}</div></div>
        <div class="right ${ch.unread ? 'has-unread' : ''}"><span class="time">${fmtTime(m.t)}</span>
        ${ch.unread ? `<span class="unread">${ch.unread}</span>` : ch.pinned ? ic('pin', 'mini') : '<span style="height:20px"></span>'}</div></li>`;
    }).join('');
  }
  updateBadge();
}
$('#chat-list').addEventListener('click', e => { const li = e.target.closest('.item[data-id]'); if (li) openChat(li.dataset.id); });

/* ---------- Yeni sohbet / kişi bağlama ---------- */
$('#btn-new').addEventListener('click', newChatSheet);
function contactRows(filter = () => true) {
  return S.contacts.filter(filter).sort((a, b) => a.name.localeCompare(b.name, 'tr'))
    .map(c => `<button class="opt" data-cid="${c.id}">${avatar(c, 'sm')}<span style="flex:1"><b>${esc(c.name)}</b><br><small style="color:var(--muted)">${esc(c.group ? (c.members || []).length + ' üye' : c.about || c.phone || '')}</small></span>${c.net || (c.phone && netContactForPhone(c.phone, true)) ? '<span class="tag">OmniFlow</span>' : ''}</button>`).join('');
}
function newChatSheet() {
  openSheet(`<h3>Yeni sohbet</h3>
    <form class="num-row" id="num-form"><input id="num-in" type="tel" inputmode="tel" placeholder="Telefon numarası yaz" autocomplete="tel"><button class="send" aria-label="Sohbet başlat">${ic('chat')}</button></form>
    <p class="hint" id="num-msg">${netHint()}</p>
    <button class="opt" data-a="phone">${ic('book')}<span>Telefon rehberinden bağla</span></button>
    <button class="opt" data-a="vcf">${ic('file')}<span>Rehber dosyası (.vcf) içe aktar</span></button>
    <button class="opt" data-a="add">${ic('userplus')}<span>Yeni kişi ekle</span></button>
    <button class="opt" data-a="group">${ic('users')}<span>Yeni grup</span></button>
    <div class="sec-t" style="padding-left:12px">Kişiler (${S.contacts.length})</div>${contactRows()}`, sh => {
    sh.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cid) { const c = contact(b.dataset.cid), nc = c?.phone && netContactForPhone(c.phone); closeSheet(); openChat(nc ? nc.id : b.dataset.cid); }
      else if (b.dataset.a === 'phone') importFromPhone();
      else if (b.dataset.a === 'vcf') importVcf();
      else if (b.dataset.a === 'add') addContactSheet();
      else if (b.dataset.a === 'group') newGroupSheet();
    };
    $('#num-form', sh).onsubmit = e => { e.preventDefault(); startByNumber($('#num-in', sh).value, $('#num-msg', sh)); };
  });
}
function addContacts(list) {
  let added = 0;
  const norm = p => (p || '').replace(/\D/g, '').slice(-10);
  for (const it of list) {
    const name = (it.name || '').trim(), phone = (it.phone || '').trim();
    if (!name && !phone) continue;
    if (phone && S.contacts.some(c => norm(c.phone) && norm(c.phone) === norm(phone))) continue;
    S.contacts.push({ id: 'c' + uid(), name: name || phone, phone, photo: it.photo || '', color: COLORS[(S.contacts.length) % COLORS.length], about: 'Merhaba! OmniFlow kullanıyorum.' });
    added++;
  }
  save(); return added;
}
async function importFromPhone() {
  if (!('contacts' in navigator && 'select' in navigator.contacts)) {
    openSheet(`<h3>Telefon rehberi</h3><p class="hint">Bu tarayıcı rehbere doğrudan erişime izin vermiyor (Android'de Chrome destekler; iPhone Safari desteklemez).</p>
      <p class="hint"><b>iPhone için:</b> Kişiler uygulamasında kişileri seç → Paylaş → dosyayı kaydet, sonra aşağıdan .vcf dosyasını içe aktar.</p>
      <button class="btn" data-a="vcf">.vcf dosyası seç</button><button class="btn ghost" data-a="add">Elle kişi ekle</button>`, sh => {
      sh.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'vcf') importVcf(); if (a === 'add') addContactSheet(); };
    });
    return;
  }
  try {
    const props = ['name', 'tel'];
    try { const sup = await navigator.contacts.getProperties(); if (sup.includes('icon')) props.push('icon'); } catch {}
    const picked = await navigator.contacts.select(props, { multiple: true });
    const list = [];
    for (const p of picked) {
      let photo = '';
      if (p.icon && p.icon[0]) { try { photo = await resizeImage(p.icon[0], 256); } catch {} }
      list.push({ name: (p.name || [])[0], phone: (p.tel || [])[0], photo });
    }
    const n = addContacts(list);
    closeSheet(); toast(n ? `${n} kişi bağlandı` : 'Yeni kişi eklenmedi'); renderChats();
    if (n) newChatSheet();
  } catch (err) { toast('Rehbere erişilemedi'); }
}
function parseVcf(txt) {
  const out = [];
  txt = txt.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  for (const card of txt.split(/BEGIN:VCARD/i).slice(1)) {
    const get = re => { const m = card.match(re); return m ? m[1].trim() : ''; };
    let name = get(/^FN[^:\n]*:(.*)$/im);
    if (!name) { const n = get(/^N[^:\n]*:(.*)$/im).split(';'); name = [n[1], n[0]].filter(Boolean).join(' '); }
    const phone = get(/^(?:item\d+\.)?TEL[^:\n]*:(.*)$/im);
    if (/ENCODING=QUOTED-PRINTABLE/i.test(card)) { try { name = decodeURIComponent(name.replace(/=([0-9A-F]{2})/gi, '%$1')); } catch {} }
    out.push({ name: name.replace(/\\,/g, ','), phone });
  }
  return out;
}
async function importVcf() {
  const f = await pickFile($('#file-vcf')); if (!f) return;
  const n = addContacts(parseVcf(await f.text()));
  closeSheet(); toast(n ? `${n} kişi içe aktarıldı` : 'Dosyada yeni kişi bulunamadı'); renderChats();
}
function addContactSheet() {
  openSheet(`<h3>Yeni kişi</h3>
    <label class="field"><span>Ad Soyad</span><input id="nc-name" autocomplete="name"></label>
    <label class="field"><span>Telefon</span><input id="nc-phone" type="tel" placeholder="+90 5xx xxx xx xx" autocomplete="tel"></label>
    <button class="btn" id="nc-save">Kaydet ve sohbet başlat</button>`, sh => {
    $('#nc-name', sh).focus();
    $('#nc-save', sh).onclick = () => {
      const name = $('#nc-name', sh).value.trim(), phone = $('#nc-phone', sh).value.trim();
      if (!name) return toast('Bir ad gir');
      if (!addContacts([{ name, phone }])) return toast('Bu numara zaten kayıtlı');
      closeSheet(); openChat(S.contacts[S.contacts.length - 1].id);
    };
  });
}
function newGroupSheet() {
  const people = S.contacts.filter(c => !c.group);
  openSheet(`<h3>Yeni grup</h3><label class="field"><span>Grup adı</span><input id="ng-name"></label>
    <div class="sec-t" style="padding-left:12px">Üyeler</div>
    ${people.map(c => `<label class="opt" style="cursor:pointer">${avatar(c, 'sm')}<span style="flex:1">${esc(c.name)}</span><input type="checkbox" value="${c.id}" style="width:20px;height:20px;accent-color:var(--red)"></label>`).join('')}
    <button class="btn" id="ng-save">Grubu oluştur</button>`, sh => {
    $('#ng-save', sh).onclick = () => {
      const name = $('#ng-name', sh).value.trim();
      const members = [...sh.querySelectorAll('input[type=checkbox]:checked')].map(i => i.value);
      if (!name) return toast('Grup adı gir');
      if (!members.length) return toast('En az bir üye seç');
      const g = { id: 'g' + uid(), name, group: true, members, color: COLORS[S.contacts.length % COLORS.length], about: '' };
      S.contacts.push(g);
      chatOf(g.id).msgs.push({ id: uid(), from: 'me', text: `"${name}" grubunu oluşturdun`, t: Date.now() });
      save(); closeSheet(); openChat(g.id);
    };
  });
}

/* =========================================================
   Sohbet ekranı
   ========================================================= */
let openChatId = null;
const REPLIES = ['Tamamdır 👍', 'Haha 😂', 'Olur, konuşuruz', 'Süper!', 'Birazdan dönüyorum', 'Ne güzel 😍', 'Anladım', 'Kesinlikle katılıyorum', 'Şu an müsait değilim, sonra yazarım', '🙏'];
function openChat(id) {
  const c = contact(id); if (!c) return;
  openChatId = id;
  const ch = chatOf(id); ch.unread = 0; ch.readT = Date.now(); save();
  const ov = $('#ov-chat');
  ov.innerHTML = `<div class="ov-head">
      <button class="icon-btn" data-a="back" aria-label="Geri">${ic('back')}</button>${avatar(c, 'sm')}
      <div class="t"><b>${esc(c.name)}</b><small id="chat-sub">${c.net ? esc((c.phone || '') + ' · OmniFlow') : c.group ? (c.members || []).map(m => contact(m)?.name.split(' ')[0]).filter(Boolean).join(', ') + ', Sen' : c.online ? 'çevrimiçi' : 'son görülme yakın zamanda'}</small></div>
      <button class="icon-btn" data-a="video" aria-label="Görüntülü ara">${ic('video')}</button>
      <button class="icon-btn" data-a="voice" aria-label="Sesli ara">${ic('phone')}</button>
      <button class="icon-btn" data-a="more" aria-label="Diğer">${ic('more')}</button></div>
    <div class="msgs" id="msgs"></div>
    <div class="composer">
      <button class="icon-btn" data-a="img" aria-label="Fotoğraf gönder">${ic('img')}</button>
      <textarea id="msg-in" rows="1" placeholder="Mesaj yaz"></textarea>
      <button class="send" data-a="send" aria-label="Gönder">${ic('send')}</button></div>`;
  renderMsgs();
  ov.classList.add('open');
  pushLayer(() => { ov.classList.remove('open'); openChatId = null; renderChats(); });

  const ta = $('#msg-in');
  ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); sendMsg(); } });
  ov.onclick = async e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    const bub = e.target.closest('.bub');
    if (a === 'back') back();
    else if (a === 'send') sendMsg();
    else if (a === 'video' || a === 'voice') startCall(id, a);
    else if (a === 'more') chatMenu(id);
    else if (a === 'img') {
      const f = await pickFile($('#file-img')); if (!f) return;
      try { sendMsg(await resizeImage(f)); } catch { toast('Görsel okunamadı'); }
    } else if (e.target.tagName === 'IMG' && bub) lightbox(e.target.src);
    else if (bub) msgMenu(id, bub.dataset.mid);
  };
}
function renderMsgs() {
  const id = openChatId, c = contact(id), box = $('#msgs'); if (!box) return;
  let lastDay = '', html = '';
  for (const m of chatOf(id).msgs) {
    const day = new Date(m.t).toDateString();
    if (day !== lastDay) { lastDay = day; const f = fmtTime(new Date(m.t).setHours(12)); html += `<div class="day">${/\d:\d/.test(f) ? 'Bugün' : f}</div>`; }
    const who = c.group && m.from !== 'me' && m.author ? `<div style="font-size:12px;font-weight:700;color:${contact(m.author)?.color || 'var(--red2)'};margin-bottom:2px">${esc(contact(m.author)?.name || '')}</div>` : '';
    html += `<div class="bub ${m.from === 'me' ? 'out' : 'in'}" data-mid="${m.id}">${who}${m.img ? `<img src="${m.img}" alt="Fotoğraf">` : ''}${m.text ? esc(m.text) : ''}<div class="meta">${m.star ? ic('star', 'st') : ''}${clock(m.t)}${m.from === 'me' ? ic('dcheck') : ''}</div></div>`;
  }
  box.innerHTML = html || `<div class="empty">${ic('chat')}İlk mesajı gönder 👋</div>`;
  box.scrollTop = box.scrollHeight;
}
function sendMsg(img) {
  const ta = $('#msg-in'), text = img ? '' : ta.value.trim();
  if (!text && !img) return;
  const id = openChatId, c = contact(id);
  if (c?.net) {
    if (img) return toast('Gerçek sohbetlerde şimdilik yalnızca metin gönderilebilir');
    ta.value = ''; ta.style.height = '';
    netSend(c.uid, text); return;
  }
  chatOf(id).msgs.push({ id: uid(), from: 'me', text, img: img || undefined, t: Date.now() });
  if (!img) { ta.value = ''; ta.style.height = ''; }
  save(); renderMsgs();
  autoReply(id);
}
function autoReply(id) {
  const c = contact(id);
  if (!c || c.net || Math.random() < .2) return;
  const author = c.group ? c.members[Math.floor(Math.random() * c.members.length)] : undefined;
  setTimeout(() => {
    if (openChatId !== id) return;
    const sub = $('#chat-sub'), old = sub?.textContent;
    if (sub) sub.textContent = c.group ? `${contact(author)?.name.split(' ')[0]} yazıyor…` : 'yazıyor…';
    $('#msgs')?.insertAdjacentHTML('beforeend', '<div class="typing" id="typing"><i></i><i></i><i></i></div>');
    const box = $('#msgs'); if (box) box.scrollTop = box.scrollHeight;
    setTimeout(() => {
      chatOf(id).msgs.push({ id: uid(), from: 'them', author, text: REPLIES[Math.floor(Math.random() * REPLIES.length)], t: Date.now() });
      if (openChatId === id) { if (sub) sub.textContent = old; renderMsgs(); } else { chatOf(id).unread++; renderChats(); }
      save();
    }, 1200 + Math.random() * 1200);
  }, 700);
}
function msgMenu(cid, mid) {
  const ch = chatOf(cid), m = ch.msgs.find(x => x.id === mid); if (!m) return;
  const net = contact(cid)?.net, canDel = !net || m.from === 'me';
  openSheet(`<button class="opt" data-a="star">${ic('star')}<span>${m.star ? 'Yıldızı kaldır' : 'Yıldızla'}</span></button>
    ${m.text ? `<button class="opt" data-a="copy">${ic('copy')}<span>Kopyala</span></button>` : ''}
    ${canDel ? `<button class="opt danger" data-a="del">${ic('trash')}<span>${net ? 'Herkesten sil' : 'Sil'}</span></button>` : ''}`, sh => {
    sh.onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'star') { m.star = !m.star; toast(m.star ? 'Yıldızlandı — Favoriler\'de görünür' : 'Yıldız kaldırıldı'); }
      if (a === 'copy') navigator.clipboard?.writeText(m.text).then(() => toast('Kopyalandı'), () => toast('Kopyalanamadı'));
      if (a === 'del') { if (net) { netDelete(contact(cid).uid, m.id); closeSheet(); return; } ch.msgs.splice(ch.msgs.indexOf(m), 1); }
      save(); closeSheet(); renderMsgs();
    };
  });
}
function chatMenu(id) {
  const c = contact(id), ch = chatOf(id);
  openSheet(`<h3>${esc(c.name)}</h3>${c.phone ? `<p class="hint">${esc(c.phone)}</p>` : ''}
    <button class="opt" data-a="fav">${ic('star')}<span>${c.fav ? 'Favorilerden çıkar' : 'Favorilere ekle'}</span></button>
    <button class="opt" data-a="pin">${ic('pin')}<span>${ch.pinned ? 'Sabitlemeyi kaldır' : 'Sohbeti sabitle'}</span></button>
    ${c.net ? '<p class="hint">Gerçek kişiyle sohbet: kendi mesajlarını tek tek "Herkesten sil" ile silebilirsin.</p>' : `<button class="opt" data-a="clear">${ic('chat')}<span>Sohbeti temizle</span></button>
    <button class="opt danger" data-a="del">${ic('trash')}<span>${c.group ? 'Gruptan çık ve sil' : 'Kişiyi sil'}</span></button>`}`, sh => {
    sh.onclick = async e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'fav') { c.fav = !c.fav; toast(c.fav ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı'); }
      if (a === 'pin') { ch.pinned = !ch.pinned; toast(ch.pinned ? 'Sabitlendi' : 'Sabitleme kaldırıldı'); }
      if (a === 'clear') { if (!(await ask('Bu sohbetteki tüm mesajlar silinsin mi?', 'Temizle'))) return; ch.msgs = []; renderMsgs(); }
      if (a === 'del') {
        if (!(await ask(`${c.name} silinsin mi?`))) return;
        S.contacts = S.contacts.filter(x => x.id !== id); delete S.chats[id];
        S.calls = S.calls.filter(x => x.cid !== id); S.statuses = S.statuses.filter(x => x.cid !== id);
        save(); closeSheet(); back(); return;
      }
      save(); closeSheet();
    };
  });
}

/* =========================================================
   Favoriler (tam sayfa)
   ========================================================= */
let favTabs, favFilter = 0;
function openFavorites(filter = 0) {
  favFilter = filter;
  const ov = $('#ov-fav');
  ov.innerHTML = `<div class="ov-head"><button class="icon-btn" data-a="back" aria-label="Geri">${ic('back')}</button>
    <div class="t"><b>Favoriler</b><small>Sabitlenen ve yıldızlananlar</small></div>
    <button class="icon-btn" data-a="add" aria-label="Favori kişi ekle">${ic('userplus')}</button></div>
    <div class="ov-body"><div class="fav-filters glass" id="fav-filters"></div><div id="fav-body"></div><div style="height:30px"></div></div>`;
  ov.classList.add('open');
  favTabs = Tabs($('#fav-filters'), [{ label: 'Hepsi' }, { label: 'Kişiler' }, { label: 'Görseller' }, { label: 'Mesajlar' }],
    { active: filter, onSelect(i) { favFilter = i; renderFav(); } });
  requestAnimationFrame(() => favTabs.layout());
  renderFav();
  pushLayer(() => { ov.classList.remove('open'); seg.select(segPrev, false); });
  ov.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'back') return back();
    if (a === 'add') return favPicker();
    const c = e.target.closest('[data-cid]'); if (c) return openChat(c.dataset.cid);
    const im = e.target.closest('img[data-src]'); if (im) return lightbox(im.src);
  };
}
function favData() {
  const people = S.contacts.filter(c => c.fav || S.chats[c.id]?.pinned);
  const favIds = new Set(people.map(c => c.id));
  const images = [], msgs = [];
  for (const [cid, ch] of Object.entries(S.chats)) {
    if (!contact(cid)) continue;
    for (const m of ch.msgs) {
      if (m.img && (m.star || favIds.has(cid))) images.push({ ...m, cid });
      if (m.star && m.text) msgs.push({ ...m, cid });
    }
  }
  images.sort((a, b) => b.t - a.t); msgs.sort((a, b) => b.t - a.t);
  return { people, images, msgs };
}
function renderFav() {
  const { people, images, msgs } = favData(), f = favFilter;
  const peopleHtml = people.map(c => `<li class="item" data-cid="${c.id}">${avatar(c)}<div class="mid"><div class="name">${esc(c.name)}</div>
    <div class="sub">${S.chats[c.id]?.pinned ? ic('pin', 'mini') + ' Sabitlendi' : ''}${c.fav ? ic('star', 'mini star') + ' Favori' : ''}</div></div></li>`).join('');
  const imgHtml = `<div class="grid">${images.map(m => `<img data-src="1" src="${m.img}" alt="Görsel">`).join('')}</div>`;
  const msgHtml = msgs.map(m => { const c = contact(m.cid); return `<div class="fmsg" data-cid="${m.cid}"><div class="who">${esc(m.from === 'me' ? 'Sen → ' + c.name : (m.author ? contact(m.author)?.name + ' @ ' : '') + c.name)}<span>${fmtTime(m.t)}</span></div>${esc(m.text)}</div>`; }).join('');
  const empty = (icon, t) => `<div class="empty">${ic(icon)}${t}</div>`;
  let html = '';
  if (f === 0 || f === 1) html += (f === 0 ? `<div class="sec-t">Kişiler · ${people.length}</div>` : '') + (people.length ? `<ul class="list">${peopleHtml}</ul>` : f === 1 ? empty('star', 'Favori kişi yok.<br>Sağ üstteki butondan ekleyebilirsin.') : '');
  if (f === 0 || f === 2) html += (f === 0 ? `<div class="sec-t">Görseller · ${images.length}</div>` : '<div style="height:4px"></div>') + (images.length ? imgHtml : f === 2 ? empty('img', 'Favori görsel yok.<br>Bir fotoğrafa dokunup yıldızla.') : '');
  if (f === 0 || f === 3) html += (f === 0 ? `<div class="sec-t">Mesajlar · ${msgs.length}</div>` : '') + (msgs.length ? msgHtml : f === 3 ? empty('chat', 'Yıldızlı mesaj yok.<br>Bir mesaja dokunup "Yıldızla"yı seç.') : '');
  $('#fav-body').innerHTML = html || empty('star', 'Henüz favori yok.');
}
function favPicker() {
  openSheet(`<h3>Favori kişi ekle</h3>${contactRows(c => !c.fav) || '<p class="hint">Tüm kişiler zaten favoride.</p>'}`, sh => {
    sh.onclick = e => {
      const b = e.target.closest('[data-cid]'); if (!b) return;
      contact(b.dataset.cid).fav = true; save(); closeSheet(); renderFav(); toast('Favorilere eklendi');
    };
  });
}

/* =========================================================
   Aramalar
   ========================================================= */
function renderCalls() {
  const ul = $('#call-list');
  const list = S.calls.filter(x => contact(x.cid)).sort((a, b) => b.t - a.t);
  if (!list.length) { ul.innerHTML = `<li class="empty">${ic('phone')}Henüz arama yok.</li>`; return; }
  ul.innerHTML = list.map(x => {
    const c = contact(x.cid);
    const dir = x.dir === 'missed' ? `<span class="miss" style="display:flex;gap:4px;align-items:center">${ic('callin', 'mini miss')} Cevapsız</span>` : `${ic(x.dir === 'in' ? 'callin' : 'callout', 'mini')} ${x.dir === 'in' ? 'Gelen' : 'Giden'}`;
    return `<li class="item" data-cid="${c.id}" data-type="${x.type}">${avatar(c)}
      <div class="mid"><div class="name ${x.dir === 'missed' ? 'miss' : ''}">${esc(c.name)}</div>
      <div class="sub">${dir} · ${fmtTime(x.t)}${x.dur ? ' · ' + fmtDur(x.dur) : ''}</div></div>
      <button class="icon-btn red" data-call="${x.type}" aria-label="Geri ara">${ic(x.type === 'video' ? 'video' : 'phone')}</button></li>`;
  }).join('');
}
$('#call-list').addEventListener('click', e => {
  const li = e.target.closest('.item'); if (!li) return;
  const b = e.target.closest('[data-call]');
  if (b) startCall(li.dataset.cid, b.dataset.call); else openChat(li.dataset.cid);
});
$('#btn-new-call').addEventListener('click', () => {
  openSheet(`<h3>Kimi aramak istersin?</h3>${S.contacts.filter(c => !c.group).sort((a, b) => a.name.localeCompare(b.name, 'tr')).map(c =>
    `<div class="opt">${avatar(c, 'sm')}<span style="flex:1">${esc(c.name)}</span>
     <button class="icon-btn red" data-cid="${c.id}" data-t="voice" aria-label="Sesli">${ic('phone')}</button>
     <button class="icon-btn red" data-cid="${c.id}" data-t="video" aria-label="Görüntülü">${ic('video')}</button></div>`).join('')}`, sh => {
    sh.onclick = e => { const b = e.target.closest('[data-t]'); if (b) { closeSheet(); startCall(b.dataset.cid, b.dataset.t); } };
  });
});

/* ---------- Arama ekranı (kamera / mikrofon) ---------- */
let call = null;
async function startCall(cid, type) {
  if (call) return;
  const c = contact(cid), ov = $('#ov-call');
  call = { cid, type, start: Date.now(), connectedAt: 0, stream: null, facing: 'user', muted: false, camOff: false, timers: [] };
  ov.innerHTML = `<div class="call">
      ${type === 'video' ? '<video class="local mirror" autoplay playsinline muted></video>' : ''}
      <div class="who">${avatar(c, 'lg pulse')}<b>${esc(c.name)}</b><small id="call-st">${type === 'video' ? 'Görüntülü arama' : 'Sesli arama'} · Aranıyor…</small></div>
      <div class="note">Not: Karşı tarafa gerçek bağlantı için bir arama sunucusu (WebRTC) gerekir; bu ekran kameranı ve mikrofonunu kullanır.</div>
      <div class="call-ctrl glass">
        <button data-a="mute" aria-label="Mikrofon">${ic('mic')}</button>
        ${type === 'video' ? `<button data-a="cam" aria-label="Kamera">${ic('video')}</button><button data-a="flip" aria-label="Kamerayı çevir">${ic('flip')}</button>` : `<button data-a="spk" aria-label="Hoparlör">${ic('speaker')}</button>`}
        <button class="end" data-a="end" aria-label="Aramayı bitir">${ic('phone')}</button></div></div>`;
  ov.classList.add('open');
  pushLayer(() => endCall());
  ov.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'end') back();
    if (a === 'mute') { call.muted = !call.muted; call.stream?.getAudioTracks().forEach(t => t.enabled = !call.muted); b.classList.toggle('off', call.muted); b.innerHTML = ic(call.muted ? 'micoff' : 'mic'); }
    if (a === 'cam') { call.camOff = !call.camOff; call.stream?.getVideoTracks().forEach(t => t.enabled = !call.camOff); b.classList.toggle('off', call.camOff); b.innerHTML = ic(call.camOff ? 'videooff' : 'video'); }
    if (a === 'spk') b.classList.toggle('off');
    if (a === 'flip') { call.facing = call.facing === 'user' ? 'environment' : 'user'; getMedia(); }
  };
  await getMedia();
  if (!call) return;
  const st = () => $('#call-st');
  call.timers.push(setTimeout(() => { if (call && st()) st().textContent = 'Çalıyor…'; }, 1500));
  call.timers.push(setTimeout(() => {
    if (!call) return;
    call.connectedAt = Date.now();
    $('.call .av')?.classList.remove('pulse');
    $('.call video.local')?.classList.add('pip');
    call.timers.push(setInterval(() => { if (call && st()) st().textContent = fmtDur(Math.round((Date.now() - call.connectedAt) / 1000)); }, 1000));
  }, 4000));
}
async function getMedia() {
  if (!navigator.mediaDevices?.getUserMedia) { toast('Bu tarayıcı kamera/mikrofon desteklemiyor (https gerekir)'); return; }
  try {
    call.stream?.getTracks().forEach(t => t.stop());
    const s = await navigator.mediaDevices.getUserMedia({ audio: true, video: call.type === 'video' ? { facingMode: call.facing } : false });
    if (!call) { s.getTracks().forEach(t => t.stop()); return; }
    call.stream = s;
    s.getAudioTracks().forEach(t => t.enabled = !call.muted);
    const v = $('.call video.local');
    if (v) { v.srcObject = s; v.classList.add('live'); v.classList.toggle('mirror', call.facing === 'user'); }
  } catch { toast('Kamera/mikrofon izni verilmedi'); }
}
function endCall() {
  if (!call) return;
  call.timers.forEach(t => { clearTimeout(t); clearInterval(t); });
  call.stream?.getTracks().forEach(t => t.stop());
  const dur = call.connectedAt ? Math.round((Date.now() - call.connectedAt) / 1000) : 0;
  S.calls.push({ id: uid(), cid: call.cid, type: call.type, dir: 'out', t: call.start, dur });
  save(); call = null;
  $('#ov-call').classList.remove('open');
  setTimeout(() => { if (!call) $('#ov-call').innerHTML = ''; }, 350);
  if (PAGES[nav.index] === 'calls') renderCalls();
}

/* =========================================================
   Durumlar
   ========================================================= */
function statusGroups() {
  const by = {};
  for (const s of [...S.statuses].sort((a, b) => a.t - b.t)) (by[s.cid] ||= []).push(s);
  return by;
}
function renderStatus() {
  const by = statusGroups(), mine = by.me || [];
  const others = Object.keys(by).filter(k => k !== 'me' && contact(k))
    .sort((a, b) => by[b][by[b].length - 1].t - by[a][by[a].length - 1].t);
  const unseen = others.filter(k => by[k].some(s => !S.seen[s.id]));
  const seen = others.filter(k => !unseen.includes(k));
  const card = k => { const s = by[k][by[k].length - 1], c = contact(k);
    return `<div class="story-card" data-sc="${k}" style="${s.img ? `background-image:url('${s.img}')` : `background:linear-gradient(160deg, ${s.bg}, ${shade(s.bg)})`}">
      ${avatar(c, 'sm ring')}<div>${s.text && !s.img ? `<div class="txt">${esc(s.text)}</div>` : ''}<b>${esc(c.name.split(' ')[0])}</b></div></div>`; };
  $('#status-wrap').innerHTML = `
    <div class="my-status" data-a="mine"><div style="position:relative">${avatar(contact('me'), mine.length ? 'ring' : '')}<span class="add">${ic('plus')}</span></div>
      <div><b>Durumum</b><div style="color:var(--muted);font-size:14px">${mine.length ? `${mine.length} güncelleme · ${ago(mine[mine.length - 1].t)}` : 'Durum eklemek için dokun'}</div></div></div>
    ${unseen.length ? `<div class="sec-t">Son güncellemeler</div><div class="story-row">${unseen.map(card).join('')}</div>` : ''}
    ${seen.length ? `<div class="sec-t">Görüntülenenler</div><ul class="list">${seen.map(k => { const c = contact(k), l = by[k][by[k].length - 1];
      return `<li class="item" data-sc="${k}">${avatar(c, 'ring seen')}<div class="mid"><div class="name">${esc(c.name)}</div><div class="sub">${ago(l.t)}</div></div></li>`; }).join('')}</ul>` : ''}
    ${!others.length ? `<div class="empty">${ic('status')}Kişilerinden henüz durum yok.</div>` : ''}`;
}
$('#status-wrap').addEventListener('click', e => {
  if (e.target.closest('.add')) return newStatusSheet();
  if (e.target.closest('[data-a="mine"]')) return statusGroups().me ? openStory('me', true) : newStatusSheet();
  const sc = e.target.closest('[data-sc]'); if (sc) openStory(sc.dataset.sc);
});
$('#btn-new-status').addEventListener('click', newStatusSheet);
function newStatusSheet() {
  let bg = COLORS[0];
  openSheet(`<h3>Durum ekle</h3>
    <button class="opt" data-a="photo">${ic('camera')}<span>Fotoğraf paylaş</span></button>
    <div class="sec-t" style="padding-left:12px">${ic('text', 'mini')} Metin durumu</div>
    <label class="field"><textarea id="st-text" rows="3" maxlength="200" placeholder="Ne düşünüyorsun?"></textarea></label>
    <div class="colors">${COLORS.map((c, i) => `<button data-c="${c}" class="${i ? '' : 'on'}" style="background:${c}" aria-label="Renk"></button>`).join('')}</div>
    <button class="btn" data-a="post">Paylaş</button>`, sh => {
    sh.onclick = async e => {
      const cb = e.target.closest('[data-c]');
      if (cb) { bg = cb.dataset.c; sh.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === cb)); return; }
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'post') {
        const text = $('#st-text', sh).value.trim(); if (!text) return toast('Bir şey yaz');
        S.statuses.push({ id: uid(), cid: 'me', text, bg, t: Date.now() });
      } else if (a === 'photo') {
        const f = await pickFile($('#file-img')); if (!f) return;
        try { S.statuses.push({ id: uid(), cid: 'me', img: await resizeImage(f), t: Date.now() }); } catch { return toast('Görsel okunamadı'); }
      } else return;
      save(); closeSheet(); renderStatus(); toast('Durum paylaşıldı · 24 saat görünür');
    };
  });
}
let story = null;
function openStory(cid, mineOnly = false) {
  const by = statusGroups();
  const order = mineOnly ? ['me'] : Object.keys(by).filter(k => k !== 'me' && contact(k))
    .sort((a, b) => by[b][by[b].length - 1].t - by[a][by[a].length - 1].t);
  let gi = Math.max(0, order.indexOf(cid));
  const first = by[order[gi]].findIndex(s => !S.seen[s.id]);
  story = { by, order, gi, si: first < 0 ? 0 : first, raf: 0, t0: 0, paused: false, elapsed: 0 };
  $('#ov-story').classList.add('open');
  pushLayer(() => { cancelAnimationFrame(story?.raf); story = null; $('#ov-story').classList.remove('open'); renderStatus(); });
  showStory();
}
function showStory() {
  if (!story) return;
  const { by, order } = story, list = by[order[story.gi]], s = list[story.si], c = contact(s.cid);
  S.seen[s.id] = true; save();
  const ov = $('#ov-story');
  ov.innerHTML = `<div class="story" style="${s.img ? `background-image:url('${s.img}');background-color:#000` : `background:linear-gradient(160deg, ${s.bg}, ${shade(s.bg)})`}">
    <div class="bars">${list.map((_, i) => `<i><b style="width:${i < story.si ? 100 : 0}%"></b></i>`).join('')}</div>
    <div class="sh">${avatar(c, 'sm')}<div class="t"><b>${esc(c.name)}</b><small>${ago(s.t)}</small></div>
      ${s.cid === 'me' ? `<button class="icon-btn" data-a="del" aria-label="Sil">${ic('trash')}</button>` : ''}
      <button class="icon-btn" data-a="close" aria-label="Kapat">${ic('x')}</button></div>
    ${!s.img && s.text ? `<div class="txt">${esc(s.text)}</div>` : ''}
    ${s.img && s.text ? `<div style="position:absolute;bottom:calc(40px + var(--safe-b));left:0;right:0;text-align:center;padding:10px;background:rgba(0,0,0,.4)">${esc(s.text)}</div>` : ''}
    <div class="tap l" data-a="prev"></div><div class="tap r" data-a="next"></div></div>`;
  ov.onclick = e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'close') back();
    if (a === 'next') stepStory(1);
    if (a === 'prev') stepStory(-1);
    if (a === 'del') {
      S.statuses = S.statuses.filter(x => x.id !== s.id); save(); toast('Durum silindi');
      list.splice(story.si, 1);
      if (!list.length) return back();
      story.si = Math.min(story.si, list.length - 1); showStory();
    }
  };
  ov.onpointerdown = () => { if (story) story.paused = true; };
  ov.onpointerup = ov.onpointercancel = () => { if (story) story.paused = false; };
  const bar = ov.querySelectorAll('.bars b')[story.si], DUR = 5000;
  story.elapsed = 0; let last = performance.now();
  cancelAnimationFrame(story.raf);
  const tick = now => {
    if (!story) return;
    if (!story.paused) story.elapsed += now - last;
    last = now;
    bar.style.width = Math.min(100, story.elapsed / DUR * 100) + '%';
    if (story.elapsed >= DUR) return stepStory(1);
    story.raf = requestAnimationFrame(tick);
  };
  story.raf = requestAnimationFrame(tick);
}
function stepStory(d) {
  if (!story) return;
  cancelAnimationFrame(story.raf);
  const list = story.by[story.order[story.gi]];
  story.si += d;
  if (story.si >= list.length) { story.gi++; story.si = 0; }
  if (story.si < 0) { if (story.gi > 0) { story.gi--; story.si = story.by[story.order[story.gi]].length - 1; } else story.si = 0; }
  if (story.gi >= story.order.length) return back();
  showStory();
}

/* =========================================================
   Profil
   ========================================================= */
function renderProfile() {
  const me = S.me, favs = S.contacts.filter(c => c.fav).length;
  const stars = Object.values(S.chats).reduce((n, ch) => n + ch.msgs.filter(m => m.star).length, 0);
  $('#profile-wrap').innerHTML = `
    <div class="prof"><div style="position:relative;width:110px;margin:0 auto" data-a="photo">${avatar(contact('me'), 'lg')}<span class="cam">${ic('camera')}</span></div>
      <h3>${esc(me.name || 'Ben')}</h3><p>${esc(me.about || '')}</p>${me.phone ? `<p style="margin-top:4px">${esc(me.phone)}</p>` : ''}</div>
    <div class="stats glass"><div><b>${S.contacts.filter(c => !c.group).length}</b><span>Kişi</span></div><div><b>${Object.values(S.chats).filter(c => c.msgs.length).length}</b><span>Sohbet</span></div><div><b>${favs}</b><span>Favori</span></div><div><b>${stars}</b><span>Yıldızlı</span></div></div>
    <div class="menu">
      <button data-a="name">${ic('edit')}<span>Ad</span><small>${esc(me.name)}</small></button>
      <button data-a="about">${ic('info')}<span>Hakkımda</span><small>${esc(me.about || '')}</small></button>
      <button data-a="phone">${ic('phone')}<span>Telefon</span><small>${esc(me.phone || 'Ekle')}</small></button></div>
    <div class="menu">
      <button data-a="link">${ic('book')}<span>Telefon rehberini bağla</span></button>
      <button data-a="stars">${ic('star')}<span>Yıldızlı mesajlar</span><small>${stars}</small></button>
      <button data-a="favs">${ic('users')}<span>Favori kişiler</span><small>${favs}</small></button></div>
    <div class="menu net-card"><button data-a="netphone">${ic('chat')}<span>Çevrimiçi yazışma<br><small>${esc(netStatusText())}</small></span></button></div>
    <div class="menu">${S.contacts.some(c => !c.net) ? `<button data-a="demo">${ic('users')}<span>Örnek kişileri ve sohbetleri kaldır</span></button>` : ''}${S.me.photo ? `<button data-a="rmphoto">${ic('img')}<span>Profil fotoğrafını kaldır</span></button>` : ''}
      <button data-a="reset" class="danger">${ic('trash')}<span>Tüm verileri sıfırla</span></button></div>
    <p style="text-align:center;color:var(--muted);font-size:12px;margin:16px">OmniFlow · veriler bu cihazda saklanır</p>`;
}
$('#profile-wrap').addEventListener('click', async e => {
  const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
  if (a === 'photo') {
    const f = await pickFile($('#file-img')); if (!f) return;
    try { S.me.photo = await resizeImage(f, 320); save(); renderProfile(); toast('Profil fotoğrafı güncellendi'); } catch { toast('Görsel okunamadı'); }
  }
  if (a === 'rmphoto') { S.me.photo = ''; save(); renderProfile(); }
  if (a === 'name' || a === 'about' || a === 'phone') {
    const labels = { name: 'Adın', about: 'Hakkımda', phone: 'Telefon numaran' };
    openSheet(`<h3>${labels[a]}</h3><label class="field"><input id="pf-in" value="${esc(S.me[a])}" ${a === 'phone' ? 'type="tel"' : ''} maxlength="${a === 'about' ? 120 : 40}"></label><button class="btn" id="pf-save">Kaydet</button>`, sh => {
      const inp = $('#pf-in', sh); inp.focus();
      const go = () => { const v = inp.value.trim(); if (a === 'name' && !v) return toast('Ad boş olamaz'); S.me[a] = v; save(); closeSheet(); renderProfile(); netRegister(); };
      $('#pf-save', sh).onclick = go; inp.onkeydown = ev => { if (ev.key === 'Enter') go(); };
    });
  }
  if (a === 'link') importFromPhone();
  if (a === 'netphone') phoneSheet();
  if (a === 'demo' && await ask('Örnek kişiler, sohbetler, aramalar ve durumlar kaldırılsın mı? Gerçek sohbetlerin kalır.', 'Kaldır')) {
    S.contacts = S.contacts.filter(c => c.net);
    for (const k of Object.keys(S.chats)) if (!k.startsWith('net:')) delete S.chats[k];
    S.calls = S.calls.filter(x => String(x.cid).startsWith('net:')); S.statuses = S.statuses.filter(x => x.cid === 'me');
    S.noDemo = true; save(); renderProfile(); renderChats(); toast('Örnekler kaldırıldı');
  }
  if (a === 'stars') openFavorites(3);
  if (a === 'favs') openFavorites(1);
  if (a === 'reset' && await ask('Tüm sohbetler, kişiler ve ayarlar silinip örnek verilere dönülsün mü?', 'Sıfırla')) {
    S = seed(); save(); renderProfile(); syncNet(); renderChats(); toast('Veriler sıfırlandı');
  }
});

/* =========================================================
   Çevrimiçi yazışma: telefon numarasıyla gerçek kişiler
   people/<kullanıcı>  : {phone, name, about, t}   (herkes okur, herkes yalnızca kendini yazar)
   outbox/<kullanıcı>  : {convs: {<alıcı>: [{id, text, t}]}}  (gönderdiği mesajlar)
   ========================================================= */
const NET = { db: null, me: null, ready: false, canWrite: null, people: {}, outboxes: {}, myConvs: {}, inflight: 0, failed: false };
const KEEP = 150;
function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d[0] === '0') d = '90' + d.slice(1);
  else if (d.length === 10 && d[0] === '5') d = '90' + d;
  return d;
}
const fmtPhone = d => d ? '+' + d.replace(/^(90)(\d{3})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5') : '';
const registered = () => !!(NET.me && NET.people[NET.me]?.phone);
function netHint() {
  if (!NET.db) return 'Numarayla gerçek kişilerle yazışma, uygulama paylaşılan bağlantıdan açıldığında çalışır.';
  if (!NET.ready) return 'Bağlanıyor…';
  return registered() ? `Senin numaran: ${fmtPhone(NET.people[NET.me].phone)}. Yazdığın numara OmniFlow'a kayıtlıysa sohbet açılır.` : 'Önce kendi numaranı kaydetmen gerekiyor (Profil → Çevrimiçi yazışma).';
}
function netStatusText() {
  if (!NET.db) return 'Bu görünümde kullanılamıyor';
  if (NET.canWrite === false || NET.failed) return 'Bu sayfada yazma iznin yok';
  if (!NET.ready) return 'Bağlanıyor…';
  return registered() ? 'Numaran kayıtlı: ' + fmtPhone(NET.people[NET.me].phone) : 'Numaranı kaydet, arkadaşların seni bulsun';
}
function uidForPhone(phone) {
  const n = normPhone(phone); if (n.length < 7) return null;
  const hit = Object.entries(NET.people).filter(([u, p]) => u !== NET.me && p.phone === n).sort((a, b) => (b[1].t || 0) - (a[1].t || 0))[0];
  return hit ? hit[0] : null;
}
function ensureNetContact(u) {
  const id = 'net:' + u, p = NET.people[u] || {};
  let c = S.contacts.find(x => x.id === id);
  if (!c) { c = { id, net: true, uid: u, name: '', color: COLORS[S.contacts.length % COLORS.length] }; S.contacts.push(c); }
  c.name = (p.name || '').trim() || fmtPhone(p.phone) || c.name || 'OmniFlow kullanıcısı';
  c.phone = fmtPhone(p.phone) || c.phone || '';
  c.about = p.about || c.about || '';
  return c;
}
function netContactForPhone(phone, peek) {
  if (!NET.ready) return null;
  const u = uidForPhone(phone); if (!u) return null;
  return peek ? true : ensureNetContact(u);
}
async function initNet() {
  if (!window.claude?.use) { renderBanner(); return; }
  let db = null, user = null;
  try { [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); } catch {}
  if (!db || !user) { renderBanner(); return; }
  const me = await user.id();
  if (!me) { renderBanner(); return; }
  NET.db = db; NET.me = me; NET.canWrite = await user.can('data.write');
  renderBanner();
  const slow = setTimeout(() => { if (!NET.ready) { NET.slow = true; renderBanner(); } }, 10000);
  const onErr = e => { console.warn('OmniFlow db', e?.code); };
  db.collection('people').onSnapshot(s => {
    const next = {}; s.docs.forEach(d => { next[d.id] = d.data(); });
    NET.people = next;
    if (!s.metadata.fromCache) { NET.ready = true; NET.slow = false; clearTimeout(slow); }
    syncNet();
  }, onErr);
  db.collection('outbox').onSnapshot(s => {
    const next = {}; s.docs.forEach(d => { next[d.id] = d.data(); });
    NET.outboxes = next;
    if (!NET.inflight && !s.metadata.hasPendingWrites) NET.myConvs = JSON.parse(JSON.stringify(next[me]?.convs || {}));
    syncNet();
  }, onErr);
}
function syncNet() {
  if (!NET.me) return;
  const me = NET.me, peers = new Set(Object.keys(NET.myConvs).filter(k => NET.myConvs[k]?.length));
  for (const [u, ob] of Object.entries(NET.outboxes)) if (u !== me && ob?.convs?.[me]?.length) peers.add(u);
  for (const u of peers) {
    const c = ensureNetContact(u), ch = chatOf(c.id);
    const stars = new Set(ch.msgs.filter(m => m.star).map(m => m.id));
    const mine = (NET.myConvs[u] || []).map(m => ({ id: m.id, text: String(m.text || ''), t: +m.t || 0, from: 'me' }));
    const theirs = (NET.outboxes[u]?.convs?.[me] || []).map(m => ({ id: m.id, text: String(m.text || ''), t: +m.t || 0, from: 'them' }));
    ch.msgs = [...mine, ...theirs].sort((a, b) => a.t - b.t).map(m => stars.has(m.id) ? { ...m, star: true } : m);
    if (openChatId === c.id) ch.readT = Date.now();
    ch.unread = ch.msgs.filter(m => m.from === 'them' && m.t > (ch.readT || 0)).length;
  }
  for (const c of S.contacts) if (c.net && NET.people[c.uid]) ensureNetContact(c.uid);
  save();
  if (openChatId?.startsWith('net:')) renderMsgs();
  renderChats();
  if (PAGES[nav.index] === 'profile') renderProfile();
  const hint = $('#num-msg'); if (hint && !hint.dataset.locked) hint.textContent = netHint();
}
function writeOutbox() {
  NET.inflight++;
  const body = { convs: NET.myConvs, t: Date.now() };
  while (JSON.stringify(body).length > 200000) {           // belge sınırı: en eski mesajları kırp
    const k = Object.keys(body.convs).sort((a, b) => body.convs[b].length - body.convs[a].length)[0];
    if (!k || body.convs[k].length <= 1) break;
    body.convs[k] = body.convs[k].slice(Math.ceil(body.convs[k].length / 4));
  }
  NET.chain = (NET.chain || Promise.resolve()).then(() => NET.db.doc('outbox/' + NET.me).set(body))
    .catch(e => { NET.failed = e?.code === 'invalid_argument'; toast(e?.code === 'quota_exceeded' ? 'Depolama dolu, mesaj gönderilemedi' : NET.failed ? 'Bu sayfada mesaj gönderme iznin yok' : 'Mesaj gönderilemedi'); })
    .finally(() => { NET.inflight--; });
}
function netSend(u, text) {
  if (!NET.db) return toast('Çevrimiçi yazışma kullanılamıyor');
  if (!registered()) { phoneSheet(); return toast('Önce kendi numaranı kaydet'); }
  NET.myConvs[u] = [...(NET.myConvs[u] || []), { id: uid(), text: text.slice(0, 2000), t: Date.now() }].slice(-KEEP);
  syncNet(); writeOutbox();
}
function netDelete(u, mid) {
  NET.myConvs[u] = (NET.myConvs[u] || []).filter(m => m.id !== mid);
  syncNet(); writeOutbox(); toast('Mesaj herkesten silindi');
}
async function netRegister() {
  if (!NET.db || !NET.me) return;
  const phone = normPhone(S.me.phone);
  if (phone.length < 10) return;
  try {
    await NET.db.doc('people/' + NET.me).set({ phone, name: (S.me.name || '').slice(0, 40), about: (S.me.about || '').slice(0, 120), t: Date.now() });
  } catch (e) { NET.failed = e?.code === 'invalid_argument'; toast(NET.failed ? 'Bu sayfada kayıt iznin yok' : 'Numara kaydedilemedi'); }
}
function phoneSheet() {
  if (!NET.db) return toast('Çevrimiçi yazışma bu görünümde kullanılamıyor');
  openSheet(`<h3>Numaranı kaydet</h3>
    <p class="hint">Arkadaşların seni bu numarayla bulup yazabilir. Numara SMS ile doğrulanmaz; doğru numaranı yaz.</p>
    <label class="field"><span>Adın</span><input id="ph-name" maxlength="40" value="${esc(S.me.name === 'Ben' ? '' : S.me.name)}" autocomplete="name"></label>
    <label class="field"><span>Telefon numaran</span><input id="ph-num" type="tel" inputmode="tel" placeholder="05xx xxx xx xx" value="${esc(S.me.phone)}" autocomplete="tel"></label>
    <button class="btn" id="ph-save">Kaydet</button>`, sh => {
    $('#ph-save', sh).onclick = async () => {
      const name = $('#ph-name', sh).value.trim(), num = $('#ph-num', sh).value.trim(), n = normPhone(num);
      if (!name) return toast('Adını yaz');
      if (n.length < 10) return toast('Geçerli bir numara yaz');
      if (uidForPhone(num)) toast('Uyarı: bu numara başka bir hesapta da kayıtlı');
      S.me.name = name; S.me.phone = fmtPhone(n); save();
      await netRegister(); closeSheet(); renderProfile(); renderChats();
      if (!NET.failed) toast('Numaran kaydedildi');
    };
  });
}
function startByNumber(num, msgEl) {
  const say = t => { if (msgEl) { msgEl.textContent = t; msgEl.dataset.locked = '1'; } else toast(t); };
  if (normPhone(num).length < 10) return say('Geçerli bir telefon numarası yaz (ör. 0532 123 45 67).');
  if (!NET.db) return say('Gerçek kişilerle yazışma, uygulama paylaşılan bağlantıdan açıldığında çalışır.');
  if (!NET.ready) return say('Bağlanıyor, birkaç saniye sonra tekrar dene.');
  if (!registered()) { closeSheet(); phoneSheet(); return; }
  if (normPhone(num) === NET.people[NET.me].phone) return say('Bu senin numaran.');
  const c = netContactForPhone(num);
  if (!c) return say('Bu numara henüz OmniFlow\'da kayıtlı değil. Bu uygulamanın bağlantısını o kişiye gönder; numarasını kaydedince burada yazışabilirsiniz.');
  save(); closeSheet(); openChat(c.id);
}
function renderBanner() {
  const el = $('#net-banner'); if (!el) return;
  let html = '';
  if (NET.db && NET.ready && !registered() && NET.canWrite !== false) html = `<button class="banner" data-a="reg">${ic('phone')}<span><b>Numaranı kaydet</b><br>Arkadaşların seni numaranla bulup yazabilsin</span></button>`;
  else if (NET.db && !NET.ready && NET.slow) html = `<div class="banner">${ic('info')}<span>Sunucuya ulaşılamıyor, bağlantı bekleniyor…</span></div>`;
  el.innerHTML = html;
}
$('#net-banner')?.addEventListener('click', e => { if (e.target.closest('[data-a=reg]')) phoneSheet(); });

/* ---------- Başlat ---------- */
renderChats();
initNet();
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !/claude\.ai|claudeusercontent/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}

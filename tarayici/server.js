// Kalıcı tarayıcı sunucusu: tek bir Chromium oturumunu açık tutar, komutları HTTP ile alır.
const http = require('http');
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const PORT = Number(process.env.TARAYICI_PORT || 9333);
const PROFILE = process.env.TARAYICI_PROFIL || path.join(__dirname, '.profil');
const SHOTS = process.env.TARAYICI_CIKTI || path.join(__dirname, 'cikti');
fs.mkdirSync(SHOTS, { recursive: true });

const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || '';
let ctx, page;
process.on('unhandledRejection', e => console.error(e));
const log = [];

async function start() {
  ctx = await chromium.launchPersistentContext(PROFILE, {
    headless: true,
    ...(PROXY ? { proxy: { server: PROXY, bypass: 'localhost,127.0.0.1' } } : {}),
    viewport: { width: 1366, height: 900 },
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  });
  ctx.on('page', p => { page = p; hook(p); });
  page = ctx.pages()[0] || await ctx.newPage();
  hook(page);
}
function hook(p) {
  p.on('console', m => { log.push(`[${m.type()}] ${m.text()}`); if (log.length > 200) log.shift(); });
  p.on('dialog', d => { log.push(`[dialog] ${d.message()}`); d.accept().catch(() => {}); });
}

// Görünür etkileşimli öğeleri numaralandırır (data-tid ile).
async function elements() {
  return page.evaluate(() => {
    const sel = 'a[href],button,input,textarea,select,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[contenteditable=true],summary,label[for]';
    const out = []; let i = 0;
    document.querySelectorAll('[data-tid]').forEach(e => e.removeAttribute('data-tid'));
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.visibility === 'hidden' || cs.display === 'none') continue;
      el.setAttribute('data-tid', ++i);
      const tag = el.tagName.toLowerCase();
      const label = (el.innerText || el.value || el.getAttribute('aria-label') || el.placeholder || el.title || el.name || el.alt || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      const extra = tag === 'a' ? ' → ' + el.getAttribute('href').slice(0, 80) : (el.type ? ` (${el.type})` : '');
      out.push(`[${i}] <${tag}> ${label}${extra}`);
      if (i >= 300) break;
    }
    return out.join('\n');
  });
}
const ensure = async t => { if (/^\d+$/.test(String(t)) && !(await page.locator(`[data-tid="${t}"]`).count())) await elements(); };
const loc = t => /^\d+$/.test(String(t)) ? page.locator(`[data-tid="${t}"]`) : page.locator(t);
const text = async (max = 6000) => (await page.evaluate(() => document.body ? document.body.innerText : '')).replace(/\n{3,}/g, '\n\n').slice(0, max);
const info = async () => `URL: ${page.url()}\nBaşlık: ${await page.title()}`;

const cmds = {
  async git([url]) { if (!/^https?:|^file:|^about:/.test(url)) url = 'https://' + url; await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {}); return `${await info()}\n\n${await text(3000)}`; },
  async metin([max]) { return `${await info()}\n\n${await text(Number(max) || 15000)}`; },
  async ogeler() { return `${await info()}\n\n${await elements()}`; },
  async tikla([t]) { await ensure(t); await loc(t).first().click({ timeout: 10000 }); await page.waitForLoadState('domcontentloaded').catch(() => {}); await page.waitForTimeout(800); return await info(); },
  async yaz([t, ...rest]) { await ensure(t); await loc(t).first().fill(rest.join(' '), { timeout: 10000 }); return 'yazıldı'; },
  async tus([k]) { await page.keyboard.press(k); await page.waitForTimeout(800); return await info(); },
  async sec([t, ...v]) { await ensure(t); await loc(t).first().selectOption(v.join(' ')); return 'seçildi'; },
  async surukle([x1, y1, x2, y2, adim]) { const n = Number(adim) || 12; await page.mouse.move(+x1, +y1); await page.mouse.down(); for (let i = 1; i <= n; i++) { await page.mouse.move(+x1 + (x2 - x1) * i / n, +y1 + (y2 - y1) * i / n); await page.waitForTimeout(16); } await page.mouse.up(); await page.waitForTimeout(500); return 'sürüklendi'; },
  async tiklaxy([x, y]) { await page.mouse.click(+x, +y); await page.waitForTimeout(500); return await info(); },
  async kaydir([dy]) { await page.mouse.wheel(0, Number(dy) || 800); await page.waitForTimeout(400); return 'kaydırıldı'; },
  async bekle([ms]) { await page.waitForTimeout(Number(ms) || 1000); return 'beklendi'; },
  async geri() { await page.goBack().catch(() => {}); return await info(); },
  async ekran([name]) { const f = path.resolve(SHOTS, name || `ekran-${Date.now()}.png`); await page.screenshot({ path: f, fullPage: false }); return f; },
  async tamekran([name]) { const f = path.resolve(SHOTS, name || `tam-${Date.now()}.png`); await page.screenshot({ path: f, fullPage: true }); return f; },
  async js(code) { const r = await page.evaluate(code.join(' ')); return typeof r === 'string' ? r : JSON.stringify(r, null, 2); },
  async html([max]) { return (await page.content()).slice(0, Number(max) || 20000); },
  async sekmeler() { return ctx.pages().map((p, i) => `${i}${p === page ? '*' : ' '} ${p.url()}`).join('\n'); },
  async sekme([i]) { page = ctx.pages()[Number(i)]; await page.bringToFront(); return await info(); },
  async yenisekme([url]) { page = await ctx.newPage(); hook(page); return url ? cmds.git([url]) : 'yeni sekme'; },
  async konsol() { return log.splice(0).join('\n') || '(boş)'; },
  async durum() { return await info(); },
  async kapat() { setTimeout(async () => { await ctx.close(); process.exit(0); }, 50); return 'kapatılıyor'; },
};

start().then(() => {
  http.createServer((req, res) => {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      let out;
      try {
        const { cmd, args = [] } = JSON.parse(body || '{}');
        if (!ctx || !ctx.browser || ctx.pages().length === 0 && cmd !== 'kapat') { try { page = await ctx.newPage(); hook(page); } catch { await start(); } }
        if (page.isClosed()) { page = ctx.pages()[0]; }
        if (!cmds[cmd]) throw new Error('Bilinmeyen komut: ' + cmd + '\nKomutlar: ' + Object.keys(cmds).join(', '));
        out = await cmds[cmd](args); res.writeHead(200);
      } catch (e) { out = 'HATA: ' + e.message; res.writeHead(500); }
      res.end(String(out));
    });
  }).listen(PORT, '127.0.0.1', () => console.log('tarayıcı hazır :' + PORT));
});

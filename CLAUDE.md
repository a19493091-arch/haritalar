# Claude için çalışma notları

## Web'de işlem yapma altyapısı (`tarayici/`)
Kullanıcı bir sitede bir şey yapmamı istediğinde **kendim** tarayıcıyla girip yaparım.
Kalıcı bir Chromium oturumu (Playwright) `tarayici/server.js` ile açık tutulur; çerezler
`tarayici/.profil/` içinde saklanır. Komutlar `tarayici/t` ile gönderilir (sunucu kapalıysa
otomatik başlar):

| Komut | İş |
|---|---|
| `t git <url>` | Sayfayı aç, başlık + metnin başını göster |
| `t metin [max]` | Sayfanın görünür metni |
| `t ogeler` | Tıklanabilir/yazılabilir öğeleri `[n]` numaralarıyla listele |
| `t tikla <n\|css>` | Öğeye tıkla |
| `t yaz <n\|css> <metin>` | Alana yaz |
| `t tus <Enter\|Tab...>` | Tuşa bas |
| `t sec <n\|css> <değer>` | Açılır listeden seç |
| `t surukle x1 y1 x2 y2` / `t tiklaxy x y` | Fareyle sürükle / koordinata tıkla |
| `t kaydir [px]` / `t bekle [ms]` / `t geri` | Gezinme |
| `t ekran [ad.png]` / `t tamekran` | Ekran görüntüsü (`tarayici/cikti/`) — Read ile bakılır |
| `t js <kod>` / `t html` | Sayfada JS çalıştır / HTML al |
| `t sekmeler` / `t sekme <i>` / `t yenisekme [url]` | Sekmeler |
| `t konsol` / `t durum` / `t kapat` | Konsol logları, durum, kapatma |

Akış: `git` → `ogeler` → `tikla`/`yaz` → `ekran` ile doğrula. `ogeler` her sayfa
değişiminden sonra yeniden çalıştırılmalı (numaralar yenilenir).

### Sınırlar
- Ağ, bulut ortamının izin listesine bağlıdır; engelli sitede `ERR_TUNNEL_CONNECTION_FAILED` görülür.
- Şifre, ödeme, satın alma, mesaj/gönderi paylaşma gibi geri alınamaz adımlardan önce kullanıcıya sorarım.
- CAPTCHA ve iki adımlı doğrulama otomatik geçilemez; kullanıcıdan yardım istenir.
- Giriş yapılması gereken sitelerde şifreyi sohbete yazdırmam; kullanıcı kendi bilgisayarını
  (Remote Control) bağlarsa onun tarayıcısı üzerinden çalışılabilir.

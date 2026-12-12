# 🦊 Kelimo — Dil Öğrenme Uygulaması

Oyunlaştırılmış, tarayıcıda çalışan bir dil öğrenme uygulaması. Kurulum gerektirmez:
`index.html` dosyasını tarayıcıda açman yeterli.

## Özellikler
- **3 kurs:** İngilizce, Almanca, İspanyolca (Türkçe konuşanlar için)
- **Ders yolu:** üniteler ve kilitli/açık ders düğümleri; dersler sırayla açılır
- **6 alıştırma türü:** kelime seçme (iki yönlü), kelime bankasıyla cümle kurma (iki yönlü),
  eşleştirme, yazarak cevaplama, dinleme (tarayıcının konuşma sentezi ile)
- **Kalpler:** her hata 1 kalp götürür, 20 dakikada 1 kalp dolar; pratik yaparak kalp kazanılır
- **XP, günlük hedef ve seri (streak)**
- Yanlış yapılan sorular dersin sonunda tekrar sorulur
- Ses efektleri, konfeti, klavye kısayolları (Enter, 1–4), karanlık mod, mobil uyumlu
- İlerleme tarayıcıda (`localStorage`) saklanır

## Yerelde çalıştırma
```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Yeni içerik ekleme
`data.js` içindeki bir üniteye `words` (`[türkçe, hedef]`) ve `sentences` ekle;
alıştırmalar bu verilerden otomatik üretilir. Yeni bir dil için `COURSES` nesnesine
aynı yapıda bir kurs ekle.

---

# ✨ Zeka — Yapay Zeka Asistanı (`ai/`)

Claude (Anthropic) ile çalışan, Türkçe arayüzlü bir sohbet asistanı. Kurulum gerektirmez.

## Özellikler
- **5 mod:** Bilgi edin, Görsel oluştur (SVG çizim), Yaz veya düzenle, Web'de ara
  (yerelde gerçek web araması ve kaynaklar; claude.ai içinde internet erişimi olmadığından
  bilgiye dayalı yanıt ve uyarı), Eskiyi araştır (tarih araştırması)
- Yanıtlar **canlı akış** (streaming) ile gelir; istenirse **durdurulabilir**
- İsteğe bağlı **düşünme özeti**, ayarlanabilir düşünme derinliği (Hızlı / Dengeli / Derin)
- Markdown (başlık, liste, tablo, kod bloğu) gösterimi, kod ve yanıt kopyalama
- Birden çok sohbet; hepsi tarayıcıda (`localStorage`) saklanır
- Beyaz, sade tema; mesaj geçiş animasyonları, daktilo efektiyle akan yanıtlar,
  "Düşünüyor…" parıltısı, renklendirilmiş kod blokları, yeniden oluşturma düğmesi
- Kısayollar: Enter gönder, Shift+Enter yeni satır, Esc durdur, Ctrl+Shift+O yeni sohbet
- Mobil uyumlu

## Kullanım
**Claude içinde:** claude.ai'de yayınlanan sayfa olarak açılır; Claude hesabınla çalışır,
API anahtarı gerekmez.

**Yerelde:**
```bash
python3 -m http.server 8000
# http://localhost:8000/ai/
```
İlk açılışta Ayarlar'a Anthropic API anahtarını gir (console.anthropic.com → API Keys).

> ⚠️ Anahtar tarayıcıda saklanır ve istekler doğrudan tarayıcıdan gönderilir. Bu yöntem
> kişisel kullanım içindir; uygulamayı herkese açık yayınlayacaksan anahtarı bir sunucu
> arkasına taşı.

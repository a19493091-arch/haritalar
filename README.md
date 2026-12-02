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

# 💬 OmniFlow — Mesajlaşma Uygulaması (`omniflow/`)

Beyaz temalı, kırmızı vurgulu, telefonda çalışan mesajlaşma uygulaması. `omniflow/index.html`'i aç
(veya `python3 -m http.server` ile `/omniflow/`). Telefonda "Ana ekrana ekle" ile uygulama gibi kurulur.

- **Alt navigasyon:** kenarlara değmeyen koyu şeffaf (cam) çubuk — Durum · Aramalar · Sohbetler · Profil
- **Kayan belirteç:** hangi sekmede olduğunu gösteren şeffaf, yuvarlak kenarlı belirteç; parmakla **sürüklenebilir**
  (navigasyon çubuğunda, Tümü/Favoriler/Gruplar çubuğunda ve Favoriler filtresinde)
- **Sohbetler:** yarısı kırmızı yarısı beyaz OmniFlow logosu, kırmızı + butonu, arama, sabitleme, okunmamış sayısı,
  fotoğraf gönderme, mesaj yıldızlama/kopyalama/silme, gruplar
- **Favoriler (tam sayfa):** sabitlenen/yıldızlanan kişiler, görseller, mesajlar — Hepsi/Kişiler/Görseller/Mesajlar filtresi
- **Kişileri bağlama:** Android Chrome'da telefon rehberinden seçme; iPhone'da `.vcf` dosyası içe aktarma; elle ekleme
- **Görüntülü / sesli arama:** kamera ve mikrofonla arama ekranı, mikrofon/kamera kapatma, kamera çevirme, arama kaydı
- **Durumlar:** metin (renkli) veya fotoğraf durumu, 24 saat sonra silinir, ilerleme çubuklu görüntüleyici
- **Profil:** fotoğraf, ad, hakkımda, telefon, istatistikler

Not: Veriler cihazda saklanır. Gerçek kişilere mesaj iletmek ve gerçek görüntülü görüşme için bir sunucu
(hesaplar + WebRTC sinyal sunucusu) gerekir; şu an karşı taraf yanıtları örnek olarak üretilir.

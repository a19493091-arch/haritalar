# SnapStages — Personel Giriş & Çıkış Sistemi

Tek dosyalık, internet gerektirmeyen kartlı giriş/çıkış uygulaması.
`index.html` dosyasını tarayıcıda (Chrome/Edge) açmanız yeterli. Kurulum yok.

## Ekranlar
- **Kart Okut:** Canlı saat, animasyonlu kart okuyucu, günlük sayaçlar ve "Son Hareketler" akışı.
  Kart okutulunca tam ekran sonuç kartı açılır:
  - **GİRİŞ** (yeşil): fotoğraf/baş harfler, ad soyad, görev, departman, giriş saati, tarih, zamanında/geç bilgisi, konfeti
  - **ÇIKIŞ** (kırmızı): çıkış ve giriş saati, çalışma süresi, erken çıkış/fazla mesai bilgisi
  - **TANIMSIZ KART** (turuncu): tek tıkla bu kartı personele tanımlama
- **Hareketler:** Güne göre liste, arama, kayıt silme, içeride kalanlara elle çıkış, Excel (CSV) indirme.
- **Rapor:** Tarih aralığında kişi başı çalışılan gün, toplam süre, ortalama giriş saati,
  geç kalma, erken çıkış ve fazla mesai. Excel (CSV) indirme.
- **Personel:** Fotoğraflı personel kartları, içeride/dışarıda durumu, ekleme/düzenleme/silme.
  Kart numarası okutularak doldurulabilir.
- **Ayarlar:** Mesai saatleri, geç kalma toleransı, sonuç ekranı süresi, tekrar okutma engeli,
  ses ve konfeti, yönetici şifresi, yedek al/yükle, örnek personel.

## Kart okuyucu
USB RFID/NFC kart okuyucular klavye gibi çalışır (kart numarasını yazıp Enter'a basar), ek kurulum gerekmez.
Aynı kart, ayarlardaki süre (varsayılan 10 sn) içinde tekrar okutulursa çift okuma sayılıp yok sayılır.
Android Chrome'da (HTTPS üzerinden açıldığında) telefonun kendi NFC'si ile de okutulabilir.

## Yönetici şifresi
Ayarlar'dan şifre belirlenirse Hareketler, Rapor, Personel ve Ayarlar sekmeleri şifreyle açılır;
Kart Okut ekranına dönülünce tekrar kilitlenir.

## Veriler
Veriler tarayıcının `localStorage` alanında, bu bilgisayarda saklanır.
Ayarlar > **Yedek al / Yedek yükle** ile düzenli yedek almanız önerilir.

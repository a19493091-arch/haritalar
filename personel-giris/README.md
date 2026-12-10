# SnapStages — Personel Giriş & Çıkış Sistemi

Tek dosyalık, internet gerektirmeyen kartlı giriş/çıkış uygulaması.
`index.html` dosyasını tarayıcıda (Chrome/Edge) açmanız yeterli.

## Kullanım
1. **Personel** sekmesinden personeli ekleyin. Kart numarasını yazabilir ya da
   "Kartı okutarak doldur"a basıp kartı okutabilirsiniz.
2. **Kart Okut** ekranında kart okutulduğunda:
   - İlk okutma → **GİRİŞ** (yeşil): ad soyad, görev, departman, giriş saati ve tarih
   - Sonraki okutma → **ÇIKIŞ** (kırmızı): çıkış saati, giriş saati ve çalışma süresi
   - Kayıtlı olmayan kart → **TANIMSIZ KART** uyarısı ve "Bu kartı kaydet" butonu
3. **Hareketler** sekmesinde günlük kayıtlar, içeride olanlar ve Excel (CSV) dışa aktarım.

## Kart okuyucu
USB RFID/NFC kart okuyucular klavye gibi çalışır (kart numarasını yazıp Enter'a basar);
ek kurulum gerekmez. Aynı kart 10 saniye içinde tekrar okutulursa çift okuma sayılıp yok sayılır.

## Veriler
Veriler tarayıcının `localStorage` alanında, bu bilgisayarda saklanır.
Personel sekmesindeki **Yedek al / Yedek yükle** ile yedekleyebilirsiniz.

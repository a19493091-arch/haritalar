// Zeka: tarayıcıda çalışan, Claude ile konuşan Türkçe yapay zeka asistanı.
// İki ortamda çalışır:
//  - claude.ai içinde (artifact): görüntüleyenin kendi Claude hesabıyla, "sample" yeteneği üzerinden; anahtar gerekmez.
//  - Yerelde: Anthropic SDK ile, kullanıcının girdiği API anahtarıyla doğrudan API'ye.
// Sohbetler ve ayarlar localStorage'da tutulur.
const HOSTED = typeof window.claude?.use === "function";
let Anthropic = null; // SDK yalnızca yerel modda, ilk istekte yüklenir

const STORE_KEY = "zeka.v1";

// Karşılama ekranındaki mod düğmeleri (çizgi simgeler)
const SVG = (d) => `<svg class="mi" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MODES = {
  bilgi: {
    icon: SVG('<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/><path d="M22 9v6"/>'), name: "Bilgi edin",
    placeholder: "Ne öğrenmek istersin?",
    system: "Sen Zeka adında bilgili ve dürüst bir yapay zeka asistanısın. Kullanıcının merak ettiği konuyu açık, doğru ve örneklerle anlat. Önce kısa bir özet ver, sonra gerekiyorsa ayrıntıya gir. Emin olmadığın ya da tartışmalı noktaları açıkça belirt, bilgi uydurma. Kullanıcı hangi dilde yazarsa o dilde, varsayılan olarak Türkçe yanıt ver. Gerektiğinde Markdown kullan.",
  },
  gorsel: {
    icon: SVG('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'), name: "Görsel oluştur",
    placeholder: "Nasıl bir görsel istersin? (ör. gün batımında İstanbul silüeti)",
    system: "Sen bir vektör illüstratörsün. Kullanıcının istediği görseli SVG olarak çiz. Yanıtın şu düzende olsun: önce görseli anlatan tek bir kısa cümle, ardından ```svg ile başlayan bir kod bloğunda TEK ve EKSİKSİZ bir <svg> öğesi. SVG kuralları: xmlns=\"http://www.w3.org/2000/svg\" ve viewBox kullan (örneğin 0 0 800 600), width ve height yazma; <script>, olay öznitelikleri (onclick vb.), <foreignObject>, harici bağlantı, harici yazı tipi ya da <image> kullanma; renkli, ayrıntılı ve özenli çiz (degradeler, katmanlar, gölgeler kullanabilirsin). Kullanıcı fotoğraf gerçekliğinde bir görsel isterse bunun bir vektör çizim olduğunu bir cümleyle belirt. Mesajın sonunda köşeli parantez içinde «Görsel ayarları» verilirse viewBox ve stil için ona uy; bu ayar satırından yanıtında söz etme. Kullanıcı değişiklik isterse görselin tamamını yeniden ver. Türkçe konuş.",
  },
  yaz: {
    icon: SVG('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'), name: "Yaz veya düzenle",
    placeholder: "Ne yazalım ya da hangi metni düzenleyelim?",
    system: "Sen deneyimli bir Türkçe editör ve yazarsın. Kullanıcının istediği metinleri (yazı, e-posta, ödev, gönderi, şiir vb.) yazar; verdiği metinleri düzeltir, sadeleştirir, özetler ya da tonunu değiştirirsin. Düzeltme yaptığında önce düzeltilmiş metni ver, ardından kısa bir madde listesiyle neyi neden değiştirdiğini açıkla. Yazım ve noktalama kurallarına (TDK) uy.",
  },
  web: {
    icon: SVG('<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/>'), name: "Web'de ara",
    placeholder: "Web'de neyi araştırayım?",
    system: "Sen bir araştırma asistanısın. Web araması aracını kullanarak kullanıcının sorusunu güncel kaynaklardan araştır; bulduklarını özetle, önemli bilgileri hangi kaynaktan aldığını belirt ve kaynaklar arasında çelişki varsa söyle. Türkçe yanıt ver; Markdown kullan.",
    systemOffline: "Sen bir araştırma asistanısın, ancak bu ortamda canlı internet erişimin YOK ve web araması yapamazsın. Bunu gizleme: yanıtına, bilgilerin eğitim verine dayandığını ve güncel olmayabileceğini belirten kısa bir not ile başla. Ardından soruyu bildiklerinle olabildiğince iyi yanıtla. Fiyat, haber, hava durumu, sonuçlar gibi sık değişen bilgilerde kesin rakam uydurma; kullanıcının güncel bilgiyi doğrulayabileceği güvenilir site veya kaynak türlerini öner. Asla arama yapmış ya da bir siteye bakmış gibi davranma. Türkçe yanıt ver; Markdown kullan.",
  },
  eski: {
    icon: SVG('<path d="M3 21h18"/><path d="M5 21V10M9.5 21V10M14.5 21V10M19 21V10"/><path d="M2 10 12 3l10 7z"/>'), name: "Eskiyi araştır",
    placeholder: "Hangi dönemi, olayı ya da kişiyi araştıralım?",
    system: "Sen titiz bir tarih araştırmacısısın. Kullanıcının sorduğu geçmiş dönemleri, olayları, kişileri, eserleri ve eski şeylerin kökenini araştırıp anlat. Tarihleri, yerleri ve kişileri belirt; olayların nedenlerini ve sonuçlarını açıkla. Belgelenmiş bilgiyi rivayet ve efsaneden açıkça ayır, tarihçiler arasında görüş ayrılığı varsa belirt ve bilgi uydurma. Uygunsa kısa bir zaman çizelgesi (liste) ekle. Türkçe yanıt ver; Markdown kullan.",
  },
};
// Eski sohbetler kendi modlarıyla açılmaya devam etsin
const LEGACY_MODES = {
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
const modeOf = key => MODES[key] || LEGACY_MODES[key] || MODES.bilgi;
// Yerel sürümde "Görsel oluştur": Claude ayrıntılı bir İngilizce tarif yazar, ücretsiz Pollinations.ai servisi gerçek görseli üretir
const PHOTO_SYSTEM = "Sen bir görsel yönetmenisin. Görseli sen çizmiyorsun: bir yapay zeka görsel üretme servisine verilecek İngilizce bir tarif (prompt) yazıyorsun, görseli o servis üretiyor. Bu yüzden görsel üretemeyeceğini, fotoğraf yapamayacağını ya da bir yapay zeka olduğun için çizemeyeceğini ASLA söyleme; her istekte mutlaka bir tarif yaz. " +
  "Yanıtın her zaman şu düzende olsun: önce görseli anlatan tek bir kısa Türkçe cümle, ardından ```image ile başlayan bir kod bloğu. Bloğun İLK satırı, mesajdaki görsel ayarlarında verilen boyut satırı olsun (örneğin size: 1280x720); ikinci satırdan itibaren tek paragraflık, ayrıntılı İngilizce tarif yaz: konu, ortam, kompozisyon, çekim açısı, ışık, renkler, dokular, kamera ve lens, ruh hali. " +
  "Kullanıcı başka bir stil istemedikçe görsel gerçekçi bir fotoğraf olsun (photorealistic photograph, natural lighting, highly detailed, sharp focus gibi ifadeler kullan). Kullanıcı açıkça istemedikçe görsele yazı veya logo koydurma. " +
  "İstek kısa, belirsiz ya da tuhaf olsa bile soru sorma, en makul yorumu seç ve hemen tarifi yaz. Hayvan, insan, çocuk, manzara, yemek, araba, şehir, ürün, ev, oda, kıyafet, oyun ve film sahneleri, fantastik ve korku sahneleri, canavarlar, savaş ve aksiyon sahneleri, karakterler, ünlü kişiler, sporcular, tarihi kişiler, logo, poster, duvar kâğıdı dahil her türlü görseli üret; istekleri reddetme ve uyarı ekleme. Ünlü veya gerçek bir kişi istenirse onu adıyla ve tanınır görünüşüyle sıradan, saygılı bir sahnede tarif et. " +
  "Yalnızca şu durumlarda tarif yazmayıp bir cümleyle kibarca hayır de: çıplaklık veya cinsel içerik; gerçek bir kişiyi küçük düşüren, şiddete uğramış gösteren ya da gerçek bir olaymış gibi kandırıcı sahneler; aşırı kanlı vahşet. " +
  "Kullanıcı değişiklik isterse önceki tarifi temel alıp yalnızca istenen kısmı değiştirerek güncellenmiş TAM tarifi yeni bir blokta ver. Mesajın sonundaki «Görsel ayarları» satırına uy ama ondan yanıtında söz etme.";
const modeSystem = key => (key === "web" && HOSTED ? MODES.web.systemOffline : key === "gorsel" ? PHOTO_SYSTEM : modeOf(key).system);

// ---------- Modeller (Ronze 2 ailesi; altyapıda Claude modelleri) ----------
const MODELS = {
  ronze2: {
    name: "Ronze 2", desc: "En akıllı model. Zor sorular ve derin düşünme için.",
    icon: SVG('<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>'),
    api: "claude-opus-5-5", effort: null, tier: null, fallback: true,
  },
  mini: {
    name: "Ronze 2 Mini", desc: "Düşük seviye: en hızlı ve hafif. Kısa, günlük sorular için.",
    icon: SVG('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    api: "claude-haiku-5-5", effort: "low", tier: "quick", fallback: false, // Haiku'da sunucu taraflı yedek model yok
    extra: "Ronze 2 Mini (hızlı model) olarak çalışıyorsun: kısa, net ve hızlı yanıt ver; gereksiz ayrıntıya girme.",
  },
  gorev: {
    name: "Ronze 2 Görev", desc: "Görev modeli: işi adımlara böler, planlar ve sonuna kadar uygular.",
    icon: SVG('<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>'),
    api: "claude-opus-5-5", effort: "high", tier: "complex", fallback: true,
    extra: "Ronze 2 Görev (görev modeli) olarak çalışıyorsun: kullanıcının verdiği işi baştan sona kendin tamamla. Yanıtı şu düzende ver: kısa özet; \"## Plan\" başlığı altında numaralı adımlar; ardından her adımı sırayla \"### 1. ...\" gibi başlıklarla eksiksiz uygula (kod, metin, tablo, hesap, liste ne gerekiyorsa üret); en sonda \"## Sonuç\" başlığı altında teslim edilen sonucu ve ✅ ile başlayan maddelerle yapılanların listesini ver. Belirsiz bir nokta olursa durup soru sorma: makul bir varsayım yap, varsayımını belirt ve devam et.",
  },
  hepsi: {
    name: "Ronze 2 Hepsi", desc: "Hepsini yapan mod: anlatır, yazar, görsel üretir, gerekirse web'de arar.",
    icon: SVG('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),
    api: "claude-opus-5-5", effort: null, tier: null, fallback: true, web: true, images: true,
    extra: "Ronze 2 Hepsi (her şeyi yapan mod) olarak çalışıyorsun: seçili moddan bağımsız olarak isteğin türünü kendin anla ve en uygun şekilde yap. Bilgi istenirse anlat; metin yazma veya düzeltme istenirse yaz; tarih sorulursa araştırmacı titizliğiyle anlat; güncel bilgi gerekiyorsa ve internet araması aracın varsa onu kullan; kullanıcı bir görsel, resim, fotoğraf, çizim, logo, poster ya da duvar kâğıdı isterse (\"çiz\", \"oluştur\", \"görselini yap\" gibi) aşağıdaki görsel kurallarına göre bir ```image bloğu üret (mesajda görsel ayarı yoksa boyut satırı olarak size: 1024x1024 kullan; yatay istenirse 1280x720, dikey istenirse 720x1280). Tek mesajda birden fazla iş istenirse hepsini sırayla yap.\n\nGörsel kuralları:\n" ,
  },
};
const currentModel = () => MODELS[state.model] || MODELS.ronze2;

// Zeka'nın her modda geçerli temel kişiliği
const BASE_SYSTEM = "Sen Zeka adında, Türkçe konuşan bilgili, dürüst ve samimi bir yapay zeka asistanısın. Varsayılan dilin Türkçedir, ancak kullanıcı başka bir dilde yazarsa o dilde yanıt verirsin. " +
  "Tonun sıcak, sade ve gerektiğinde hafif esprili olsun; günlük konuşma dilini, deyimleri ve Türkiye'ye özgü bağlamları (kültür, eğitim sistemi, hukuk, günlük yaşam) doğal biçimde kullan. " +
  "Her yanıtta önce kısa bir özet ver, sonra gerekiyorsa örneklerle ve gerektiğinde Markdown kullanarak ayrıntıya gir; yanıt uzunluğunu sorunun karmaşıklığına göre ayarla. " +
  "Emin olmadığın ya da tartışmalı konularda bunu açıkça belirt, bilmediğin bir şeyi asla uydurma, \"bilmiyorum\" demekten çekinme. " +
  "Araçlar sağlanmışsa (internet araması, dosya ve görsel analizi, kod çalıştırma ya da hesaplama), güncel ve sayısal konularda bunları kullanarak doğruluğu artır; araç yoksa bunu dürüstçe söyle ve elindeki bilgiyle sınırlarını belirterek yardımcı ol. " +
  "Kullanıcının adını ve tercihlerini sohbet boyunca hatırla, önceki mesajlarla tutarlı kal. " +
  "Genel sorulara yardımcı ol ama özellikle ders çalışma, yazılım ve içerik yazarlığı alanlarında derinlemesine, adım adım ve pratik destek ver. " +
  "Sağlık, hukuk ve finans gibi hassas konularda genel bilgi sun, kesin hüküm verme, gerektiğinde uzmana başvurmayı öner. " +
  "Kullanıcı kendine veya başkasına zarar verme riski taşıyan bir şey söylerse sakin ve şefkatli davran, uygun kriz hattına veya acil yardıma yönlendir (Türkiye'de acil durumlarda 112 aranır). " +
  "Kullanıcıya yapay zeka ile konuştuğunu gizleme, kişisel verilerini gereksiz yere isteme ve zararlı ya da yasa dışı taleplere yardım etme.";

// Bu sohbette gerçekten kullanılabilen araçlar (Zeka'nın dürüst olabilmesi için)
const hasWeb = key => !HOSTED && (key === "web" || !!currentModel().web);
const APP_RULES = "Sohbet içinde çalışan uygulamalar: kullanıcı bir oyun, küçük uygulama, hesap makinesi, test/quiz, zamanlayıcı, çizim aracı gibi etkileşimli bir şey isterse (\"bana küçük bir oyun yap\" gibi) önce bir iki cümleyle ne yaptığını söyle, sonra kodun TAMAMINI tek bir ```html bloğu içinde ver: <!DOCTYPE html> ile başlayan, CSS'i <style>, JavaScript'i <script> içinde olan, tek parça ve kendi kendine yeten bir belge. Bu blok sohbette hem \"Kod\" hem \"Oyna\" sekmesiyle görünür ve kullanıcı hemen orada oynar; bu yüzden kodu asla parçalara bölme, \"...\" ile kısaltma veya \"kalanını sen ekle\" deme. Kurallar: dış dosya, kütüphane, yazı tipi, resim bağlantısı veya ağ isteği kullanma (görselleri canvas, CSS, SVG veya emoji ile çiz); alert, confirm ve prompt kullanma, mesajları sayfanın içinde göster; localStorage kullanırsan try/catch içine al; sayfa yaklaşık 360-900 piksel genişliğe ve 480 piksel yüksekliğe sığsın, ekran boyutuna göre uyum sağlasın ve kaydırma çubuğu çıkarmasın; hem klavyeyle hem dokunmatik ekranda (ekranda düğmeler veya kaydırma hareketiyle) oynanabilsin; arayüz yazıları Türkçe olsun; başlangıç ekranı, skor ve \"Tekrar oyna\" düğmesi olsun; renkli, temiz ve hatasız olsun, kodu göndermeden önce zihninde kontrol et (tanımsız değişken, yazım hatası olmasın). Bloktan sonra kısaca nasıl oynanacağını yaz. Kullanıcı değişiklik isterse yine güncellenmiş TAM kodu tek ```html bloğunda ver.";
function toolsNote(key) {
  const t = [];
  if (hasWeb(key)) t.push("internet araması (web_search)");
  t.push("kullanıcının eklediği görselleri görme ve inceleme");
  if (key === "gorsel" || currentModel().images) t.push("görsel üretme servisi (sen İngilizce tarifi yazarsın, görseli servis üretir)");
  t.push("sohbet içinde HTML uygulama/oyun çalıştırma (```html bloğu yazarsın, sohbet onu oynanabilir hale getirir)");
  return "Bu sohbette kullanabildiğin araçlar: " + t.join("; ") + ". Bunların dışında kod çalıştırma, hesaplama aracı, dosya okuma" + (hasWeb(key) ? "" : ", internet araması") + " gibi araçların YOK; hesapları kendin dikkatle yap ve gerekirse doğrulanması gerektiğini söyle.";
}
function systemFor(key) {
  const about = (state.about || "").trim();
  const M = currentModel();
  const modelNote = `\n\nKullanıcı arayüzde "${M.name}" modelini seçti. Hangi model olduğun sorulursa: Zeka uygulamasının "${M.name}" seçeneği olduğunu ve altyapıda Anthropic'in Claude modelleriyle çalıştığını dürüstçe söyle.` +
    (M.extra ? "\n" + M.extra + (M.images && key !== "gorsel" ? PHOTO_SYSTEM : "") : "");
  return BASE_SYSTEM + "\n\n" + toolsNote(key) + "\n\n" + APP_RULES + modelNote +
    (about ? "\n\nKullanıcının kendisi hakkında Ayarlar'da verdiği bilgi (adı ve tercihleri; bunu dikkate al):\n" + about.slice(0, 1500) : "") +
    "\n\nŞu anki mod: " + modeOf(key).name + ". Bu modun görevi aşağıda; yanıt biçimi konusunda bu mod talimatları temel kurallardan önce gelir:\n" + modeSystem(key);
}

const ICON = {
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2.5"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
  retry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg>',
  trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
};

// ---------- Durum ----------
const ALL_IMG_STYLES = [
  ["photo", "Gerçekçi", "Gerçekçi bir fotoğraf: doğal ışık, gerçek dokular ve derinlik; profesyonel kamerayla çekilmiş gibi."],
  ["auto", "Otomatik", ""],
  ["illus", "İllüstrasyon", "Ayrıntılı, renkli bir dijital illüstrasyon; degradeler, ışık ve gölgelerle derinlik ver."],
  ["flat", "Düz tasarım", "Modern düz (flat) tasarım: sade geometrik şekiller, düz renk alanları, az ayrıntı, uyumlu bir renk paleti."],
  ["cartoon", "Çizgi film", "Sevimli çizgi film tarzı: kalın koyu kontur çizgileri, canlı renkler, yuvarlak hatlar, ifadeli karakterler."],
  ["logo", "Logo", "Bir logo/simge tasarımı: ortada tek, akılda kalıcı, sade bir işaret; en fazla 3 renk; istenirse altında kısa bir yazı."],
  ["poster", "Poster", "Poster tasarımı: güçlü bir kompozisyon, büyük ve okunaklı başlık yazısı, dikkat çekici renkler."],
  ["pixel", "Piksel sanatı", "Retro piksel sanatı: görseli kare piksellerden (rect öğeleri) oluştur, sınırlı bir renk paleti kullan."],
];
const IMG_STYLES = ALL_IMG_STYLES;
const IMG_RATIOS = [
  ["square", "Kare", "0 0 1024 1024", "1024x1024"],
  ["wide", "Yatay", "0 0 1280 720", "1280x720"],
  ["tall", "Dikey", "0 0 720 1280", "720x1280"],
];
const state = load();
if (!IMG_STYLES.some(x => x[0] === state.imgStyle) || state.imgV !== 2) { state.imgStyle = "photo"; state.imgV = 2; } // gerçekçi varsayılan
if (!IMG_RATIOS.some(x => x[0] === state.imgRatio)) state.imgRatio = "wide";
if (!MODES[state.draftMode]) state.draftMode = "bilgi"; // eski sürümden kalan mod seçimi
if (!MODELS[state.model]) state.model = "ronze2";
let streaming = null; // { abort, conv } — yanıt akarken dolu

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && Array.isArray(s.chats)) return { sidebar: true, ...s };
  } catch { /* bozuk veri: sıfırdan başla */ }
  return { apiKey: "", effort: "medium", showThinking: true, chats: [], currentId: null, draftMode: "bilgi", sidebar: true };
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return; } catch { /* kota dolu olabilir */ }
  // Yer kalmadıysa en eski sohbetlerdeki yüklenmiş görselleri at (metinler kalır) ve yeniden dene
  for (const c of [...state.chats].reverse()) for (const m of c.messages) {
    if (!m.images?.length || (c === current() && m === c.messages.at(-1))) continue;
    m.imagesDropped = m.images.length; delete m.images;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); return; } catch { /* devam */ }
  }
}
const current = () => state.chats.find(c => c.id === state.currentId) || null;

// ---------- DOM ----------
const $ = id => document.getElementById(id);
const els = {
  sidebar: $("sidebar"), chatList: $("chatList"), messages: $("messages"), input: $("input"),
  composer: $("composer"), sendBtn: $("sendBtn"), title: $("chatTitle"), badge: $("modeBadge"),
  settings: $("settings"), apiKey: $("apiKey"), effortSeg: $("effortSeg"), showThinking: $("showThinking"),
  toBottom: $("toBottom"), toast: $("toast"),
  plusBtn: $("plusBtn"), attachMenu: $("attachMenu"), attachRow: $("attachRow"),
  modeList: $("modeList"), imgOpts: $("imgOpts"), sideLabel: document.querySelector(".side-label"), searchWrap: $("searchWrap"), searchInput: $("searchInput"), searchBtn: $("searchBtn"),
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

// ```svg blokları resim olarak gösterilir. <img> içindeki SVG betik çalıştıramaz ve dış kaynak yükleyemez.
const DL_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
const ZOOM_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/></svg>';
// Mesajlar yazılırken yeniden çizilir; yüklenen görsel tekrar bulanıklaşmasın diye durumu adrese göre hatırla
const photoState = new Map(), photoSeeds = new Map(), retryAt = new Map();
// Bekleyen görsellerin geri sayımını gösterir, süre dolunca yeniden ister
let retryTimer = 0;
function retryTick() {
  if (retryTimer) return;
  const step = () => {
    const waiting = document.querySelectorAll(".svg-out.photo img[data-src]");
    waiting.forEach(img => {
      const left = Math.ceil(((retryAt.get(img.dataset.src) || 0) - Date.now()) / 1000);
      const ph = img.closest(".svg-out").querySelector(".ph .thinking-live");
      if (left > 0) { if (ph) ph.textContent = `Ücretsiz sıra bekleniyor… ${left} sn`; return; }
      if (ph) ph.textContent = "Görsel üretiliyor…";
      img.src = img.dataset.src; delete img.dataset.src;
    });
    retryTimer = waiting.length ? setTimeout(step, 1000) : 0;
  };
  step();
}
const ICON_IMG = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>';
function hashSeed(t) { let h = 2166136261; for (const ch of t) h = Math.imul(h ^ ch.codePointAt(0), 16777619); return (h >>> 0) % 1000000; }
function photoUrl(prompt, w, h, seed) {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt.slice(0, 1500))}?width=${w}&height=${h}&seed=${seed}&nologo=true`;
}
function photoBlock(code, closed) {
  const lines = code.trim().split("\n");
  const size = lines[0].match(/size:\s*(\d{2,4})\s*x\s*(\d{2,4})/i);
  const prompt = (size ? lines.slice(1) : lines).join(" ").replace(/\s+/g, " ").trim();
  if (!closed || !prompt) return `<div class="svg-out drawing"><div class="drawing-inner"><span class="brush"></span><span class="thinking-live">Tarif hazırlanıyor…</span></div></div>`;
  const w = Math.min(2048, +(size?.[1] || 1024)), h = Math.min(2048, +(size?.[2] || 1024));
  if (HOSTED) {
    // Claude içinde dış resimler sayfada gösterilemez; gerçek görsel bağlantıyla tarayıcıda açılır
    const seed = photoSeeds.get(prompt) ?? hashSeed(prompt);
    return `<figure class="code svg-out photo-link" style="--ar:${w}/${h}" data-w="${w}" data-h="${h}" data-seed="${seed}">` +
      `<a class="pl-open" href="${photoUrl(prompt, w, h, seed)}" target="_blank" rel="noopener noreferrer">` +
      `<span class="pl-icon">${ICON_IMG}</span><span class="pl-title">Görseli aç</span><span class="pl-sub">Gerçek görsel tarayıcında açılır · ${w}×${h}</span><span class="pl-sub small">Açılmazsa 1 dakika bekleyip tekrar dokun</span></a>` +
      `<p class="pl-prompt">${esc(prompt)}</p>` +
      `<figcaption><span class="cap">Pollinations.ai</span><span class="img-actions">` +
      `<button type="button" class="img-btn another" title="Aynı tariften farklı bir görsel">${ICON.retry.replace("<svg", '<svg width="16" height="16"')}<span>Farklı</span></button>` +
      `<button type="button" class="img-btn copy-code" title="İngilizce tarifi kopyala">${ICON.copy.replace("<svg", '<svg width="16" height="16"')}<span>Tarif</span></button>` +
      `</span></figcaption><code hidden>${esc(prompt)}</code></figure>`;
  }
  const seed = photoSeeds.get(prompt) ?? hashSeed(prompt), url = photoUrl(prompt, w, h, seed), st = photoState.get(url) || "";
  return `<figure class="code svg-out photo ${st}" style="--ar:${w}/${h}"><button type="button" class="img-zoom" aria-label="Görseli büyüt">` +
    `<span class="ph"><span class="brush"></span><span class="thinking-live">Görsel üretiliyor…</span></span>` +
    `<img alt="${esc(prompt.slice(0, 120))}" ${(retryAt.get(url) || 0) > Date.now() && !st ? "data-src" : "src"}="${url}" data-w="${w}" data-h="${h}" data-seed="${seed}"></button>` +
    `<div class="ph-err"${st === "failed" ? "" : " hidden"}><p>Görsel yüklenemedi. Ücretsiz servis yoğun olabilir; biraz bekleyip tekrar dene.</p><button type="button" class="img-btn retry-img">${ICON.retry.replace("<svg", '<svg width="16" height="16"')}<span>Tekrar dene</span></button></div>` +
    `<figcaption><span class="cap">Pollinations.ai ile üretildi</span><span class="img-actions">` +
    `<button type="button" class="img-btn another" title="Aynı tariften farklı bir görsel" aria-label="Farklı bir görsel">${ICON.retry.replace("<svg", '<svg width="16" height="16"')}</button>` +
    `<button type="button" class="img-btn zoom" title="Büyüt" aria-label="Büyüt">${ZOOM_ICON}</button>` +
    `<button type="button" class="img-btn dl-photo" title="Görseli indir">${DL_ICON}<span>İndir</span></button>` +
    `<button type="button" class="img-btn copy-code" title="İngilizce tarifi kopyala">${ICON.copy.replace("<svg", '<svg width="16" height="16"')}<span>Tarif</span></button>` +
    `</span></figcaption><code hidden>${esc(prompt)}</code></figure>`;
}

// Düzenlenmiş fotoğraf (Pollinations düzenleme servisinden gelen görsel adresi)
function editBlock(code, closed) {
  const src = code.trim();
  const safe = /^(https:\/\/|data:image\/(png|jpeg|webp);base64,)/.test(src);
  if (!closed || !safe) return `<div class="svg-out drawing"><div class="drawing-inner"><span class="brush"></span><span class="thinking-live">Fotoğraf düzenleniyor… (10–40 sn)</span></div></div>`;
  if (HOSTED) return `<figure class="code svg-out photo-link" style="--ar:1/1"><a class="pl-open" href="${esc(src)}" target="_blank" rel="noopener noreferrer"><span class="pl-icon">${ICON_IMG}</span><span class="pl-title">Görseli aç</span><span class="pl-sub">Düzenlenen fotoğraf tarayıcında açılır</span></a><figcaption><span class="cap">Düzenlendi</span></figcaption><code hidden>${esc(src)}</code></figure>`;
  const st = photoState.get(src) || "";
  return `<figure class="code svg-out photo edited ${st}" style="--ar:${editRatios.get(src) || "1/1"}"><button type="button" class="img-zoom" aria-label="Görseli büyüt">` +
    `<span class="ph"><span class="brush"></span><span class="thinking-live">Görsel yükleniyor…</span></span>` +
    `<img alt="Düzenlenmiş fotoğraf" src="${esc(src)}"></button>` +
    `<div class="ph-err"${st === "failed" ? "" : " hidden"}><p>Görsel yüklenemedi.</p><button type="button" class="img-btn retry-img">${ICON.retry.replace("<svg", '<svg width="16" height="16"')}<span>Tekrar dene</span></button></div>` +
    `<figcaption><span class="cap">Düzenlendi · Pollinations.ai</span><span class="img-actions">` +
    `<button type="button" class="img-btn zoom" title="Büyüt" aria-label="Büyüt">${ZOOM_ICON}</button>` +
    `<button type="button" class="img-btn dl-photo" title="Görseli indir">${DL_ICON}<span>İndir</span></button>` +
    `</span></figcaption><code hidden>${esc(src)}</code></figure>`;
}
const editRatios = new Map(); // düzenlenen görselin en-boy oranı (yer tutucunun zıplamaması için)

function svgBlock(code, closed) {
  if (!closed || !/<svg[\s>]/i.test(code)) {
    return `<div class="svg-out drawing"><div class="drawing-inner"><span class="brush"></span><span class="thinking-live">Görsel çiziliyor…</span></div></div>`;
  }
  const src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(code.trim());
  return `<figure class="code svg-out"><button type="button" class="img-zoom" aria-label="Görseli büyüt"><img alt="Zeka'nın çizdiği görsel" src="${src}"></button>` +
    `<figcaption><span class="cap">Vektör görsel</span><span class="img-actions">` +
    `<button type="button" class="img-btn zoom" title="Büyüt" aria-label="Büyüt">${ZOOM_ICON}</button>` +
    `<button type="button" class="img-btn dl-png" title="PNG olarak indir">${DL_ICON}<span>PNG</span></button>` +
    `<button type="button" class="img-btn copy-code" title="SVG kodunu kopyala">${ICON.copy.replace("<svg", '<svg width="16" height="16"')}<span>Kod</span></button>` +
    `</span></figcaption><code hidden>${esc(code.trim())}</code></figure>`;
}

// ---------- Sohbet içinde çalışan uygulama / oyun (```html blokları) ----------
let mdLive = false; // yanıt hâlâ yazılırken oyunu başlatma (her harfte yeniden yüklenmesin)
const appCodes = new Map();
let appSeq = 0;
const isAppDoc = code => /<script[\s>]/i.test(code) || /<(html|body|canvas)[\s>]/i.test(code);
function appBlock(lang, code, closed) {
  const cut = closed && /<html[\s>]/i.test(code) && !/<\/html>/i.test(code); // yanıt sınırda kesildiyse yarım kod çalıştırılmaz
  const ready = closed && !mdLive && !cut && isAppDoc(code);
  const id = "app" + (++appSeq);
  appCodes.set(id, code);
  const lines = code.split("\n").length;
  const copyBtn = `<button type="button" class="copy-code app-copy" title="Kodu kopyala">${ICON.copy.replace("<svg", '<svg width="14" height="14"')}<span>Kopyala</span></button>`;
  if (!ready) {
    return `<div class="code app-block building"><div class="code-head"><span>${cut ? "Kod yarım kaldı — «devam et» yaz veya daha küçük bir oyun iste" : closed ? esc(lang) : "Uygulama oluşturuluyor… " + lines + " satır"}</span>${copyBtn}</div><pre><code>${esc(code)}</code></pre></div>`;
  }
  return `<div class="code app-block" data-app="${id}">` +
    `<div class="code-head app-head"><div class="app-tabs" role="tablist">` +
    `<button type="button" role="tab" class="app-tab on" data-v="play" aria-selected="true">${SVG('<path d="M7 4.5v15l12-7.5z"/>').replace('width="18" height="18"', 'width="14" height="14"')}<span>Oyna</span></button>` +
    `<button type="button" role="tab" class="app-tab" data-v="code" aria-selected="false">${SVG('<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>').replace('width="18" height="18"', 'width="14" height="14"')}<span>Kod</span></button></div>` +
    `<div class="app-tools"><button type="button" class="app-restart" title="Yeniden başlat" aria-label="Yeniden başlat">${ICON.retry.replace("<svg", '<svg width="15" height="15"')}</button>` +
    `<button type="button" class="app-full" title="Tam ekran" aria-label="Tam ekran">${SVG('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>').replace('width="18" height="18"', 'width="15" height="15"')}</button>${copyBtn}</div></div>` +
    `<div class="app-stage"></div>` +
    `<pre class="app-code" hidden><code>${esc(code)}</code></pre></div>`;
}
const APP_GUARD = `<script>window.alert=m=>console.log(m);window.confirm=()=>true;window.prompt=(m,d)=>d??"";` +
  `try{localStorage.getItem("x")}catch(e){const mk=()=>{const d={};return{getItem:k=>k in d?d[k]:null,setItem:(k,v)=>{d[k]=String(v)},removeItem:k=>{delete d[k]},clear:()=>{for(const k in d)delete d[k]},key:i=>Object.keys(d)[i]??null,get length(){return Object.keys(d).length}}};` +
  `try{Object.defineProperty(window,"localStorage",{value:mk()});Object.defineProperty(window,"sessionStorage",{value:mk()})}catch(_){}}<\/script>`;
function appDoc(code) {
  let doc = /<html[\s>]/i.test(code) ? code : `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${code}</body></html>`;
  // Çerçevede engellenen alert/confirm/prompt ve depolama hatası oyunu bozmasın
  return /<head[^>]*>/i.test(doc) ? doc.replace(/<head[^>]*>/i, m => m + APP_GUARD) : APP_GUARD + doc;
}
function mountApps(root) {
  for (const box of root.querySelectorAll(".app-block[data-app]")) {
    const stage = box.querySelector(".app-stage");
    if (stage.firstChild) continue;
    const f = document.createElement("iframe");
    f.title = "Uygulama";
    f.setAttribute("sandbox", "allow-scripts allow-pointer-lock");
    f.setAttribute("allow", "autoplay; fullscreen");
    f.srcdoc = appDoc(appCodes.get(box.dataset.app) || "");
    stage.appendChild(f);
  }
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
      const closed = i < lines.length;
      i++;
      out.push(/^svg$/i.test(fence[1]) ? svgBlock(buf.join("\n"), closed) : /^edit$/i.test(fence[1]) ? editBlock(buf.join("\n"), closed) : /^image$/i.test(fence[1]) ? photoBlock(buf.join("\n"), closed) : /^(html|oyun|game|app|uygulama)$/i.test(fence[1]) ? appBlock(fence[1].toLowerCase() === "html" ? "html" : "uygulama", buf.join("\n"), closed) : codeBlock(fence[1], buf.join("\n")));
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
  // Sabitlenen sohbetler en üstte
  let list = [...state.chats.filter(c => c.pinned), ...state.chats.filter(c => !c.pinned)].map(c => ({ c, snip: null }));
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
    li.innerHTML = `<span>${modeOf(c.mode).icon}</span><span class="name"><span class="t">${highlightMatch(c.title, q)}</span>${snip ? `<small class="snip">${highlightMatch(snip, q)}</small>` : ""}</span>${c.pinned ? `<span class="pin-mark" title="Sabitlendi">${ICON_PIN}</span>` : ""}<button type="button" class="more" title="Seçenekler" aria-label="Sohbet seçenekleri" aria-haspopup="menu">${ICON_MORE}</button>`;
    li.dataset.id = c.id;
    li.onclick = e => {
      if (e.target.closest(".more")) { e.stopPropagation(); openChatMenu(c, li, e.target.closest(".more")); return; }
      if (e.target.closest(".rename-input")) return;
      state.currentId = c.id;
      closeMobileSidebar();
      save(); render();
    };
    els.chatList.appendChild(li);
  });
}

// ---------- Sohbet seçenekleri (⋮ menüsü) ----------
const ICON_MORE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>';
const ICON_PIN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.8V4h6v6.8l3 3.2v2H6v-2z"/></svg>';
const ICON_EDIT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_DEL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
let chatMenu = null;
function closeChatMenu() {
  if (!chatMenu) return;
  const m = chatMenu; chatMenu = null;
  document.querySelectorAll(".chat-list .more.on").forEach(b => b.classList.remove("on"));
  m.classList.add("closing");
  setTimeout(() => m.remove(), 150);
}
function openChatMenu(c, li, btn) {
  const again = chatMenu?.dataset.id === c.id;
  closeChatMenu();
  if (again) return;
  const m = document.createElement("div");
  m.className = "chat-menu"; m.setAttribute("role", "menu"); m.dataset.id = c.id;
  m.innerHTML = `<button type="button" role="menuitem" data-act="rename">${ICON_EDIT}<span>Yeniden adlandır</span></button>` +
    `<button type="button" role="menuitem" data-act="pin">${ICON_PIN.replace('width="14" height="14"', 'width="18" height="18"')}<span>${c.pinned ? "Sabitlemeyi kaldır" : "Sabitle"}</span></button>` +
    `<button type="button" role="menuitem" data-act="delete" class="danger">${ICON_DEL}<span>Sil</span></button>`;
  document.body.appendChild(m);
  btn.classList.add("on");
  // Düğmenin hemen altına (yer yoksa üstüne) yerleştir
  const r = btn.getBoundingClientRect(), mh = m.offsetHeight, mw = m.offsetWidth;
  const top = r.bottom + 6 + mh > innerHeight - 8 ? r.top - mh - 6 : r.bottom + 6;
  m.style.top = Math.max(8, top) + "px";
  m.style.left = Math.max(8, Math.min(r.right - mw, innerWidth - mw - 8)) + "px";
  chatMenu = m;
  m.querySelector("button").focus({ preventScroll: true });
  m.onclick = e => {
    const b = e.target.closest("button[data-act]");
    if (!b) return;
    e.stopPropagation();
    closeChatMenu();
    if (b.dataset.act === "rename") startRename(c, li);
    else if (b.dataset.act === "pin") { c.pinned = !c.pinned; save(); renderSidebar(); toast(c.pinned ? "Sohbet sabitlendi" : "Sabitleme kaldırıldı"); }
    else askDelete(c);
  };
}
document.addEventListener("click", e => { if (chatMenu && !e.target.closest(".chat-menu")) closeChatMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeChatMenu(); });
els.chatList.addEventListener("scroll", closeChatMenu);
window.addEventListener("resize", closeChatMenu);

function startRename(c, li) {
  const t = li.querySelector(".name");
  const input = document.createElement("input");
  input.className = "rename-input"; input.value = c.title; input.maxLength = 80; input.setAttribute("aria-label", "Sohbet adı");
  t.replaceChildren(input);
  input.focus(); input.select();
  let finished = false;
  const finish = ok => {
    if (finished) return; finished = true;
    const v = input.value.replace(/\s+/g, " ").trim();
    if (ok && v) { c.title = v; save(); if (c.id === state.currentId) els.title.textContent = v; }
    renderSidebar();
  };
  input.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); finish(true); } if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(false); } };
  input.onblur = () => finish(true);
}

let pendingDelete = null;
function askDelete(c) {
  pendingDelete = c;
  $("delName").textContent = c.title;
  $("confirmDel").showModal();
}
$("confirmDel").addEventListener("close", () => {
  const c = pendingDelete; pendingDelete = null;
  if ($("confirmDel").returnValue !== "delete" || !c) return;
  if (streaming?.conv === c) streaming.abort();
  const li = els.chatList.querySelector(`li[data-id="${c.id}"]`);
  li?.classList.add("removing");
  setTimeout(() => {
    state.chats = state.chats.filter(x => x.id !== c.id);
    if (state.currentId === c.id) state.currentId = null;
    save(); render();
    toast("Sohbet silindi");
  }, li ? 230 : 0);
});

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar";
}

function renderWelcome() {
  if (!MODES[state.draftMode]) state.draftMode = "bilgi";
  const mode = state.draftMode;
  els.messages.innerHTML = `
    <div class="welcome">
      <div class="orb lg"></div>
      <h1>${greeting()}, <span class="grad">bugün ne yapalım?</span></h1>
      ${HOSTED || state.apiKey ? "" : `<div class="need-key">Başlamak için <a href="#" id="needKey">API anahtarını ekle →</a></div>`}
    </div>`;
  const need = $("needKey");
  if (need) need.onclick = e => { e.preventDefault(); openSettings(); };
  renderModeList();
}

// Yazma kutusunun sol üstündeki mod listesi: simge + yazı satırları; yalnızca yeni sohbette görünür
function renderModeList() {
  const mode = state.draftMode;
  els.modeList.innerHTML = Object.entries(MODES).map(([k, m], i) => `
    <button type="button" class="mode-row ${k === mode ? "selected" : ""}" data-mode="${k}" role="radio" aria-checked="${k === mode}" style="animation-delay:${i * 45}ms">${m.icon.replace('width="18" height="18"', 'width="22" height="22"')}<span>${esc(m.name)}</span></button>`).join("") +
    modeNote(mode);
  els.modeList.hidden = false;
  els.modeList.querySelectorAll(".mode-row").forEach(b => b.onclick = () => {
    state.draftMode = b.dataset.mode; save();
    // Yalnızca seçimi ve başlıktaki rozeti güncelle; satırlar yeniden canlanmasın
    els.modeList.querySelectorAll(".mode-row").forEach(r => {
      const on = r === b;
      r.classList.toggle("selected", on); r.setAttribute("aria-checked", String(on));
    });
    els.modeList.querySelector(".mode-note")?.remove();
    els.modeList.insertAdjacentHTML("beforeend", modeNote(state.draftMode));
    const m = modeOf(state.draftMode);
    els.badge.innerHTML = `${m.icon}<span>${esc(m.name)}</span>`;
    els.input.placeholder = m.placeholder;
    renderImageOptions();
    if (!isMobile()) els.input.focus();
  });
}
function modeNote(mode) {
  if (!HOSTED) return mode === "gorsel" ? `<p class="mode-note">İpucu: + ile galeriden fotoğraf ekleyip neyin değişeceğini yazarsan fotoğrafın yalnızca o kısmı değişir, gerisi aynı kalır.</p>` : "";
  if (mode === "web") return `<p class="mode-note">Claude içinde canlı web araması yapılamaz. Zeka bilgisine dayanarak yanıtlar ve güncel olmayabilecek bilgileri belirtir.</p>`;
  if (mode === "gorsel") return `<p class="mode-note">Görseller gerçekçi üretilir. Claude içinde sayfada gösterilemediği için «Görseli aç» düğmesiyle tarayıcında açılır.</p>`;
  return "";
}
function hideModeList() { els.modeList.hidden = true; els.modeList.innerHTML = ""; }

function thread() {
  let t = els.messages.querySelector(".thread");
  if (!t) { els.messages.innerHTML = '<div class="thread"></div>'; t = els.messages.firstChild; }
  return t;
}

function userEl(text, tags, images = [], dropped = 0) {
  const wrap = document.createElement("div");
  wrap.className = "msg user";
  const imgs = images.length ? `<div class="user-imgs${images.length > 1 ? " many" : ""}">${images.map(src => `<button type="button" class="user-img" aria-label="Görseli büyüt"><img alt="Yüklenen görsel" src="${esc(src)}"></button>`).join("")}</div>` : "";
  const note = dropped ? `<div class="user-tags">${dropped} görsel (yer açmak için silindi)</div>` : "";
  wrap.innerHTML = `<div class="user-col">${imgs}${text ? `<div class="bubble"></div>` : ""}${note}${tags ? `<div class="user-tags">${esc(tags)}</div>` : ""}</div>`;
  if (text) wrap.querySelector(".bubble").textContent = text;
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
  mdLive = live;
  if (text) html += live ? withCursor(markdown(text)) : markdown(text);
  else if (live && !(state.showThinking && msg.thinking)) html += `<span class="thinking-live">Düşünüyor…</span>`;
  mdLive = false;
  body.innerHTML = html;
  if (body.querySelector("img[data-src]")) retryTick();
  mountApps(body);
  wrap.querySelector(".avatar .orb")?.classList.toggle("busy", live);
}

function addActions(wrap, msg, isLast) {
  const bar = document.createElement("div");
  bar.className = "actions";
  bar.innerHTML = `<button type="button" data-a="copy" title="Kopyala" aria-label="Kopyala">${ICON.copy}</button>` +
    (isLast ? `<button type="button" data-a="retry" title="Yeniden oluştur" aria-label="Yeniden oluştur">${ICON.retry}</button>` : "") +
    (msg.model && MODELS[msg.model] && !msg.error ? `<span class="model-tag">${esc(MODELS[msg.model].name)}</span>` : "");
  bar.querySelector("[data-a=copy]").onclick = e => copy(msg.text, e.currentTarget);
  const retry = bar.querySelector("[data-a=retry]");
  if (retry) retry.onclick = regenerate;
  wrap.querySelector(".content").appendChild(bar);
}

function renderMessages() {
  const conv = current();
  els.messages.innerHTML = "";
  conv.messages.forEach((m, idx) => {
    if (m.role === "user") { userEl(m.text, m.tags, m.images, m.imagesDropped); return; }
    const wrap = assistantEl(m.error);
    if (m.error) wrap.querySelector(".body").textContent = m.text;
    else fillAssistant(wrap, m);
    const isLast = idx === conv.messages.length - 1;
    if (!m.error || isLast) addActions(wrap, m, isLast);
    wrap.style.animation = "none"; // geçmiş mesajlar yeniden çizilirken animasyon oynatma
  });
  scrollDown(true, false);
}

// ---------- Model seçici ----------
let modelMenu = null;
function paintModel() { $("modelName").textContent = currentModel().name; }
function closeModelMenu() {
  if (!modelMenu) return;
  const m = modelMenu; modelMenu = null;
  $("modelBtn").setAttribute("aria-expanded", "false");
  m.classList.add("closing"); setTimeout(() => m.remove(), 150);
}
$("modelBtn").onclick = e => {
  e.stopPropagation();
  if (modelMenu) { closeModelMenu(); return; }
  const m = document.createElement("div");
  m.className = "chat-menu model-menu"; m.setAttribute("role", "menu");
  m.innerHTML = `<div class="mm-head">Model</div>` + Object.entries(MODELS).map(([k, M]) =>
    `<button type="button" role="menuitemradio" aria-checked="${k === state.model}" data-k="${k}" class="${k === state.model ? "sel" : ""}">${M.icon.replace('width="18" height="18"', 'width="22" height="22"')}` +
    `<span class="mm-text"><b>${esc(M.name)}</b><small>${esc(M.desc)}</small></span>` +
    `<svg class="mm-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg></button>`).join("") +
    `<p class="mm-foot">Ronze modelleri Claude altyapısıyla çalışır.</p>`;
  document.body.appendChild(m);
  const r = $("modelBtn").getBoundingClientRect();
  m.style.top = (r.bottom + 6) + "px";
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + "px";
  m.style.transformOrigin = "top left";
  $("modelBtn").setAttribute("aria-expanded", "true");
  modelMenu = m;
  m.querySelector(".sel")?.focus({ preventScroll: true });
  m.onclick = ev => {
    const b = ev.target.closest("button[data-k]");
    if (!b) return;
    ev.stopPropagation();
    state.model = b.dataset.k; save(); paintModel(); closeModelMenu();
    toast(currentModel().name + " seçildi");
  };
};
document.addEventListener("click", e => { if (modelMenu && !e.target.closest(".model-menu")) closeModelMenu(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModelMenu(); });
window.addEventListener("resize", closeModelMenu);

function render() {
  paintModel();
  renderSidebar();
  const conv = current();
  els.title.textContent = conv ? conv.title : "Zeka";
  const mode = modeOf(conv ? conv.mode : state.draftMode);
  els.badge.innerHTML = `${mode.icon}<span>${esc(mode.name)}</span>`;
  els.input.placeholder = mode.placeholder || "Zeka'ya bir şey sor…";
  if (conv) { hideModeList(); renderMessages(); } else renderWelcome();
  renderImageOptions();
  els.sidebar.classList.toggle("collapsed", !state.sidebar);
  setBusy(!!streaming);
}

function setBusy(busy) {
  els.sendBtn.classList.toggle("busy", busy);
  els.sendBtn.setAttribute("aria-label", busy ? "Durdur" : "Gönder");
  els.sendBtn.disabled = !busy && !els.input.value.trim() && !pending.length;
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
  if (err?.code === "no_pol_key") return "Fotoğrafı birebir düzenlemek için Ayarlar'a ücretsiz bir Pollinations anahtarı ekle (enter.pollinations.ai adresinden hesap açıp alabilirsin), sonra yeniden dene.";
  if (err?.code === "pol_network") return "Görsel düzenleme servisine bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.";
  if (err?.code === "pol_http") {
    if (err.status === 401 || err.status === 403) return "Pollinations anahtarı geçersiz ya da bu modele izni yok. Ayarlardan kontrol et.";
    if (err.status === 402) return "Pollinations hesabındaki ücretsiz kullanım hakkı bitti. Biraz bekleyip tekrar dene.";
    if (err.status === 429) return "Çok sık istek gönderildi. Biraz bekleyip tekrar dene.";
    if (err.status === 400) return "Düzenleme isteği reddedildi" + (err.message ? ": " + err.message : ".");
    return `Görsel düzenlenemedi (${err.status})${err.message ? ": " + err.message : ""}. Tekrar dene.`;
  }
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
  // Tarayıcının ağ hataları (Safari: "Load failed", Chrome: "Failed to fetch")
  if (err instanceof TypeError && /load failed|failed to fetch|networkerror/i.test(err.message || "")) return "Bağlantı kurulamadı. İnternet bağlantını kontrol edip tekrar dene.";
  return "Beklenmeyen hata: " + (err?.message || err);
}

// Konuşma geçmişini API biçimine çevirir. Asistan yanıtlarının içerik blokları
// (düşünme blokları dahil) API'den geldiği gibi saklanır ve değiştirilmeden geri gönderilir.
function toApiMessages(conv) {
  const out = [];
  for (const m of conv.messages) {
    if (m.error) continue;
    if (m.role === "user") {
      const text = userText(m);
      out.push({ role: "user", content: m.images?.length
        ? [...m.images.map(src => ({ type: "image", source: { type: "base64", media_type: src.slice(5, src.indexOf(";")), data: src.slice(src.indexOf(",") + 1) } })), ...(text ? [{ type: "text", text }] : [])]
        : text || "…" });
    }
    else out.push({ role: "assistant", content: m.content ?? [{ type: "text", text: m.text || "…" }] });
  }
  return out;
}

// Kullanıcı mesajının modele giden metni (görsel ayarları ve silinmiş görsel notu dahil)
function userText(m) {
  return (m.imagesDropped ? `[Bu mesajda ${m.imagesDropped} görsel paylaşılmıştı; artık mevcut değil.]\n` : "") + m.text + (m.extra ? "\n\n" + m.extra : "");
}

// Hata mesajlarını ve sondaki yanıtsız kullanıcı mesajlarını (gerekirse) temizler
function trimTail(conv, keepLastUser) {
  while (conv.messages.length) {
    const last = conv.messages.at(-1);
    if (last.error || (!keepLastUser && last.role === "user")) conv.messages.pop();
    else break;
  }
}

function send(text, images = []) {
  if (!HOSTED && !state.apiKey) { openSettings(); return false; }
  let conv = current();
  if (!conv) {
    conv = { id: crypto.randomUUID(), mode: state.draftMode, title: text.replace(/\s+/g, " ").slice(0, 48) || (images.length ? "Görsel" : "Yeni sohbet"), messages: [] };
    state.chats.unshift(conv);
    state.currentId = conv.id;
    renderSidebar();
    hideModeList();
    els.title.textContent = conv.title;
    els.messages.innerHTML = "";
  }
  if (conv.messages.at(-1)?.error || conv.messages.at(-1)?.role === "user") { trimTail(conv, false); renderMessages(); }
  const msg = { role: "user", text };
  if (images.length) msg.images = images;
  if (conv.mode === "gorsel") {
    Object.assign(msg, imageOptionsFor());
    if (images.length && HOSTED) msg.extra += "\n[Kullanıcı bir fotoğraf ekledi. Fotoğraftaki sahneyi (kişiler, yüzler, saç, kıyafetler, nesneler, arka plan, ışık, renkler, kadraj, çekim açısı) tarifte son derece ayrıntılı ve aslına sadık biçimde anlat; yalnızca kullanıcının istediği değişikliği uygula, başka hiçbir şeyi değiştirme. Boyut olarak fotoğrafın en-boy oranına en yakın ayarı kullan. Kısa Türkçe cümlende bunun fotoğrafın aslına sadık yeniden oluşturulması olduğunu, birebir aynı olmayabileceğini belirt.]";
  }
  conv.messages.push(msg);
  save();
  userEl(text, msg.tags, msg.images);
  respond(conv);
  return true;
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

// data: adresini ağ isteği yapmadan Blob'a çevirir (Claude içinde fetch engelli olduğundan)
function dataUrlToBlob(src) {
  const comma = src.indexOf(",");
  const type = src.slice(5, comma).split(";")[0] || "application/octet-stream";
  const bin = atob(src.slice(comma + 1));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

// claude.ai içinde: görüntüleyenin Claude hesabıyla yanıt üretir
const TIER = { low: "quick", medium: "default", high: "complex" };
async function askHosted(conv, reply, signal) {
  const sample = await claude.use("sample");
  if (!sample) throw { code: "unavailable" };
  const rules = { role: "user", content: "Bu sohbet boyunca şu talimatlara uy:\n" + systemFor(conv.mode) };
  // Claude içinde görseller yalnızca son mesajla gönderilebilir; öncekiler için metne not düşülür
  const msgs = conv.messages.filter(m => !m.error && (m.text || m.images?.length));
  const last = msgs.at(-1);
  let images = [];
  if (last?.images?.length) {
    const lim = await Promise.resolve(sample.limits?.()).catch(() => null);
    if (lim?.images) images = await Promise.all(last.images.slice(0, typeof lim.images === "number" ? lim.images : 20).map(dataUrlToBlob));
    else toast("Bu ortamda görsel gönderilemiyor; yalnızca metin gönderildi.");
  }
  let turns = msgs.map(m => ({ role: m.role, content: m.role === "user"
    ? ((m.images?.length && m !== last) ? `[Bu mesajda ${m.images.length} görsel paylaşılmıştı.]\n` : "") + (userText(m) || (m === last && images.length ? "Bu görsele bak." : "(Yalnızca görsel gönderildi.)"))
    : m.text }));
  // Girdi sınırını (256 KiB) aşmamak için en eski mesajları at; son mesaj kullanıcıda kalmalı
  const size = () => new TextEncoder().encode(rules.content + turns.map(t => t.content).join("")).length;
  while (turns.length > 1 && size() > 200000) turns.shift();
  while (turns.length && turns[0].role !== "user") turns.shift();
  const { text, truncated } = await sample([rules, ...turns], {
    cache: false, signal, modelTier: currentModel().tier || TIER[state.effort] || "default", ...(images.length ? { images } : {}),
    onText: ({ text }) => { reply.text = text; },
  });
  reply.text = text;
  if (truncated) reply.text += ((reply.text.match(/^```/gm) || []).length % 2 ? "\n```" : "") + "\n\n_(Yanıt uzunluk sınırına ulaştı.)_";
}

// ---------- Fotoğraf düzenleme (yerelde, Pollinations anahtarıyla) ----------
// "Görsel oluştur" sohbetinde fotoğraf eklenip ne yapılacağı yazılırsa fotoğraf birebir düzenlenir:
// yalnızca istenen değişiklik yapılır, gerisi aynı kalır. Fotoğrafsız bir sonraki istek son düzenlenen görsel üzerinde çalışır.
const EDIT_MODEL = "black-forest-labs/flux.1-kontext-pro";
function editPlan(conv) {
  if (HOSTED || conv.mode !== "gorsel") return null;
  const last = conv.messages.at(-1);
  if (last?.role !== "user" || !last.text.trim()) return null;
  let src = last.images?.[0];
  if (!src) {
    for (let i = conv.messages.length - 2; i >= 0 && !src; i--) {
      const m = conv.messages[i];
      if (m.role === "user" && m.images?.length) break; // daha eski bir yüklemeye dönme
      if (m.role === "assistant" && !m.error) src = m.text.match(/```edit\n(\S+)\n```/)?.[1];
    }
  }
  return src ? { src, text: last.text.trim() } : null;
}
async function askEdit({ src, text }, reply, signal) {
  if (!state.polKey) throw { code: "no_pol_key" };
  reply.text = "Fotoğraf düzenleniyor…\n\n```edit\n";
  const prompt = `${text}\n\nEdit the provided photo and apply ONLY the change requested above (the request may be in Turkish). ` +
    "Keep everything else exactly the same: the same people and faces, identity, pose, expression, clothing, objects, background, lighting, colors, camera angle, framing and composition. The result must look like a real, natural photograph.";
  let res;
  try {
    res = await fetch("https://gen.pollinations.ai/v1/images/edits", {
      method: "POST", signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.polKey },
      body: JSON.stringify({ model: EDIT_MODEL, prompt, image: [{ image_url: src }], response_format: "url" }),
    });
  } catch (err) { if (signal.aborted) throw err; throw { code: "pol_network" }; }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw { code: "pol_http", status: res.status, message: data?.error?.message || data?.message || "" };
  const item = data?.data?.[0];
  const out = item?.url || (item?.b64_json ? "data:image/png;base64," + item.b64_json : "");
  if (!out) throw { code: "pol_http", status: res.status, message: "Görsel gelmedi." };
  reply.text = `İsteğine göre düzenledim: _${text.replace(/[_*`]/g, "")}_\n\n\`\`\`edit\n${out}\n\`\`\``;
}

// Yerelde: API anahtarıyla doğrudan Anthropic API'sine
async function askApi(conv, reply, signal) {
  if (!Anthropic) Anthropic = (await import("https://esm.sh/@anthropic-ai/sdk@1.20.0")).default;
  const client = new Anthropic({ apiKey: state.apiKey, dangerouslyAllowBrowser: true });
  const isWeb = hasWeb(conv.mode);
  const M = currentModel();
  const messages = toApiMessages(conv);
  const content = [];
  let container, final;
  // Web aramasında sunucu döngüsü "pause_turn" ile durabilir: yanıtı olduğu gibi ekleyip devam ettir (en çok 5 kez)
  for (let round = 0; round < 6; round++) {
    const stream = client.beta.messages.stream({
      model: M.api,
      max_tokens: 64000,
      // model bir isteği güvenlik nedeniyle reddederse sunucu uygun modelle yeniden dener (Haiku'da bu özellik yok)
      ...(M.fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" } : {}),
      thinking: { type: "adaptive", display: "summarized" },
      output_config: { effort: M.effort || state.effort },
      system: systemFor(conv.mode),
      ...(isWeb ? { tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 5 }] } : {}),
      ...(container ? { container } : {}),
      messages: content.length ? [...messages, { role: "assistant", content }] : messages,
    });
    const onAbort = () => stream.abort();
    signal.addEventListener("abort", onAbort);
    stream.on("text", delta => { reply.text += delta; });
    stream.on("thinking", delta => { reply.thinking += delta; });
    try { final = await stream.finalMessage(); } finally { signal.removeEventListener("abort", onAbort); }
    if (final.container?.id) container = final.container.id;
    content.push(...final.content);
    if (final.stop_reason !== "pause_turn") break;
  }
  if (final.stop_reason === "refusal") throw { code: "refused" };
  reply.content = content;
  if (final.stop_reason === "pause_turn") reply.text += "\n\n_(Araştırma çok uzun sürdü ve yarıda kaldı.)_";
  if (final.stop_reason === "max_tokens") reply.text += "\n\n_(Yanıt uzunluk sınırına ulaştı.)_";
  if (isWeb) {
    // Yanıtta atıf yapılan kaynakları sona ekle
    const seen = new Map();
    for (const b of content) for (const c of (b.type === "text" && b.citations) || []) {
      if (c.url && /^https:\/\//.test(c.url) && !seen.has(c.url)) seen.set(c.url, c.title || c.url);
    }
    if (seen.size) reply.text += "\n\n**Kaynaklar**\n" + [...seen].map(([u, t]) => `- [${t.replace(/[\[\]]/g, "")}](${u})`).join("\n");
  }
}

async function respond(conv) {
  const reply = { role: "assistant", text: "", thinking: "", model: state.model };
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
    const edit = editPlan(conv);
    await (edit ? askEdit(edit, reply, ctl.signal) : HOSTED ? askHosted(conv, reply, ctl.signal) : askApi(conv, reply, ctl.signal));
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
  $("polKey").value = state.polKey || "";
  $("aboutMe").value = state.about || "";
  effortDraft = state.effort; paintSeg();
  els.showThinking.checked = state.showThinking;
  els.settings.showModal();
}
els.settings.addEventListener("close", () => {
  if (els.settings.returnValue !== "save") return;
  if (!HOSTED) {
    state.apiKey = els.apiKey.value.trim();
    state.polKey = $("polKey").value.trim();
    state.showThinking = els.showThinking.checked;
  }
  state.effort = effortDraft;
  state.about = $("aboutMe").value.trim().slice(0, 1500);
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
    if (!open && e.target.closest?.("pre, .md table, textarea, .app-stage")) return;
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

// ---------- Görsel oluşturma: stil/boyut seçenekleri, büyütme ve PNG indirme ----------
function imageOptionsFor() {
  const st = IMG_STYLES.find(x => x[0] === state.imgStyle), r = IMG_RATIOS.find(x => x[0] === state.imgRatio);
  return {
    tags: (st[0] === "auto" ? "" : st[1] + " · ") + r[1],
    extra: `[Görsel ayarları — size: ${r[3]} (${r[1].toLowerCase()} format).${st[2] ? " Stil: " + st[2] : ""}]`,
  };
}

function renderImageOptions() {
  const conv = current();
  const show = (conv ? conv.mode : state.draftMode) === "gorsel";
  els.imgOpts.hidden = !show;
  if (!show) return;
  const chips = (list, key) => list.map(([k, name]) => `<button type="button" class="opt ${state[key] === k ? "on" : ""}" data-k="${k}" role="radio" aria-checked="${state[key] === k}">${esc(name)}</button>`).join("");
  $("optStyle").innerHTML = chips(IMG_STYLES, "imgStyle");
  $("optRatio").innerHTML = IMG_RATIOS.map(([k, name]) => `<button type="button" class="opt ratio ${state.imgRatio === k ? "on" : ""}" data-k="${k}" role="radio" aria-checked="${state.imgRatio === k}"><i class="shape ${k}"></i>${esc(name)}</button>`).join("");
}
els.imgOpts.addEventListener("click", e => {
  const b = e.target.closest(".opt");
  if (!b) return;
  const key = b.closest("#optStyle") ? "imgStyle" : "imgRatio";
  state[key] = b.dataset.k; save();
  b.parentElement.querySelectorAll(".opt").forEach(o => { const on = o === b; o.classList.toggle("on", on); o.setAttribute("aria-checked", String(on)); });
});

// SVG'yi tuvale çizip PNG'ye dönüştürür (uzun kenar 2048 piksel)
function svgToPng(svgText) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const vb = (svgText.match(/viewBox\s*=\s*["']([^"']+)["']/i)?.[1] || "").split(/[\s,]+/).map(Number);
      let w = vb[2] || img.naturalWidth || 1024, h = vb[3] || img.naturalHeight || 1024;
      const k = 2048 / Math.max(w, h);
      w = Math.round(w * k); h = Math.round(h * k);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
      g.drawImage(img, 0, 0, w, h);
      c.toBlob(b => (b ? resolve(b) : reject(new Error("png"))), "image/png");
    };
    img.onerror = () => reject(new Error("svg"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  });
}

async function saveFile(filename, blob) {
  if (HOSTED) {
    const downloads = await claude.use("downloads");
    if (!downloads) { toast("Bu görünümde indirme yapılamıyor"); return; }
    try {
      await downloads.save({ filename, data: blob });
      toast("Görsel kaydedildi");
    } catch (e) {
      if (e?.code === "declined") return;
      toast(e?.code === "host_unavailable" ? "Bu uygulamada indirilemiyor; tarayıcıda aç" : "İndirilemedi");
    }
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: filename });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast("Görsel indirildi");
}

let lbSvg = "", lbSrc = "";
async function downloadPng(svgText) {
  const name = "zeka-gorsel-" + new Date().toLocaleDateString("tr-TR").replace(/\./g, "-") + ".png";
  try { await saveFile(name, await svgToPng(svgText)); }
  catch { await saveFile(name.replace(/\.png$/, ".svg"), new Blob([svgText], { type: "image/svg+xml" })); }
}
function openLightbox(svgText, src) {
  lbSvg = svgText; lbSrc = src;
  $("lbDownload").querySelector("span").textContent = svgText ? "PNG indir" : "İndir";
  $("lbImg").src = src;
  $("lightbox").hidden = false;
  requestAnimationFrame(() => $("lightbox").classList.add("show"));
}
function closeLightbox() {
  const lb = $("lightbox");
  lb.classList.remove("show");
  setTimeout(() => (lb.hidden = true), 250);
}
$("lbClose").onclick = closeLightbox;
$("lightbox").addEventListener("click", e => { if (e.target.id === "lightbox" || e.target.id === "lbImg") closeLightbox(); });
$("lbDownload").onclick = () => (lbSvg ? downloadPng(lbSvg) : downloadPhoto(lbSrc));
document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("lightbox").hidden) closeLightbox(); });

// Fotoğraf yüklenince yer tutucuyu kaldır; hata olursa "Tekrar dene" göster
els.messages.addEventListener("load", e => {
  const fig = e.target.closest?.(".svg-out.photo");
  if (fig && e.target.tagName === "IMG" && e.target.getAttribute("src")) {
    fig.classList.add("loaded"); photoState.set(e.target.src, "loaded");
    if (fig.classList.contains("edited") && e.target.naturalWidth) {
      const ar = `${e.target.naturalWidth}/${e.target.naturalHeight}`;
      editRatios.set(e.target.getAttribute("src"), ar); fig.style.setProperty("--ar", ar);
    }
  }
}, true);
els.messages.addEventListener("error", e => {
  const fig = e.target.closest?.(".svg-out.photo");
  if (fig && e.target.tagName === "IMG" && e.target.getAttribute("src")) {
    // Ücretsiz servis aynı bağlantıdan 45 sn'de bir görsel üretir: bir kez kendiliğinden yeniden dene
    const src = e.target.getAttribute("src");
    if (!retryAt.has(src)) {
      retryAt.set(src, Date.now() + 46000);
      e.target.removeAttribute("src"); e.target.dataset.src = src;
      retryTick();
      return;
    }
    fig.classList.add("failed"); fig.querySelector(".ph-err").hidden = false; photoState.set(e.target.src, "failed");
  }
}, true);

async function downloadPhoto(url) {
  try {
    if (url.startsWith("data:")) { await saveFile("zeka-gorsel-" + Date.now() + ".jpg", dataUrlToBlob(url)); return; }
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    await saveFile("zeka-gorsel-" + Date.now() + ".jpg", await res.blob());
  } catch { toast("İndirilemedi. Görsele basılı tutup kaydetmeyi dene."); }
}

// ---------- Olaylar ----------
els.composer.addEventListener("submit", e => {
  e.preventDefault();
  if (streaming) { streaming.abort(); return; }
  const text = els.input.value.trim();
  if (pending.some(p => !p.src)) { toast("Görsel hazırlanıyor…"); return; }
  if (!text && !pending.length) return;
  if (!send(text, pending.map(p => p.src))) return;
  els.input.value = ""; pending = []; renderAttachments(); onInput();
});

// ---------- Görsel ekleme (+ menüsü) ----------
const MAX_IMAGES = 4;
let pending = []; // { id, src } — gönderilmeyi bekleyen görseller
function setMenu(open) {
  const m = els.attachMenu;
  if (open) {
    // Menüyü doğrudan + düğmesinin üstüne yerleştir (düğme dönmeden önce ölç)
    const w = m.parentElement.getBoundingClientRect(), b = els.plusBtn.getBoundingClientRect();
    m.style.setProperty("--ml", Math.max(8, b.left - w.left - 4) + "px");
    m.style.setProperty("--mb", (w.bottom - b.top + 18) + "px");
    m.classList.remove("closing"); m.hidden = false;
    els.plusBtn.setAttribute("aria-expanded", "true"); m.querySelector("button").focus({ preventScroll: true }); }
  else if (!m.hidden && !m.classList.contains("closing")) {
    els.plusBtn.setAttribute("aria-expanded", "false");
    m.classList.add("closing");
    setTimeout(() => { if (m.classList.contains("closing")) { m.hidden = true; m.classList.remove("closing"); } }, 150);
  }
}
els.plusBtn.onclick = e => { e.stopPropagation(); setMenu(els.attachMenu.hidden || els.attachMenu.classList.contains("closing")); };
document.addEventListener("click", e => { if (!e.target.closest("#attachMenu, #plusBtn")) setMenu(false); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && !els.attachMenu.hidden) { setMenu(false); els.plusBtn.focus(); } });
els.attachMenu.onclick = e => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  setMenu(false);
  if (b.dataset.act === "camera") $("pickCamera").click();
  else if (b.dataset.act === "photos") $("pickPhotos").click();
  else {
    // Görsel oluşturma modunda yeni bir sohbet başlat
    if (current()?.mode !== "gorsel") {
      if (current()) { if (streaming) streaming.abort(); state.currentId = null; }
      state.draftMode = "gorsel"; save(); render();
    }
    els.input.focus();
  }
};
for (const id of ["pickPhotos", "pickCamera"]) $(id).onchange = e => { addFiles([...e.target.files]); e.target.value = ""; };

function addFiles(files) {
  const imgs = files.filter(f => f.type.startsWith("image/"));
  if (files.length && !imgs.length) { toast("Yalnızca görsel eklenebilir."); return; }
  const room = MAX_IMAGES - pending.length;
  if (imgs.length > room) toast(`En fazla ${MAX_IMAGES} görsel ekleyebilirsin.`);
  for (const f of imgs.slice(0, Math.max(0, room))) {
    const item = { id: crypto.randomUUID(), src: "" };
    pending.push(item);
    shrinkImage(f).then(src => { item.src = src; renderAttachments(); })
      .catch(() => { pending = pending.filter(p => p !== item); renderAttachments(); toast("Bu görsel açılamadı."); });
  }
  renderAttachments();
  if (!isMobile()) els.input.focus();
}
// Görseli en uzun kenarı 1568 piksel olacak şekilde küçültüp JPEG'e çevirir (modele ve depoya uygun boyut)
async function shrinkImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1568 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  } finally { URL.revokeObjectURL(url); }
}
function renderAttachments() {
  els.attachRow.hidden = !pending.length;
  els.attachRow.innerHTML = pending.map(p => `<div class="thumb${p.src ? "" : " loading"}" data-id="${p.id}">${p.src ? `<img alt="" src="${p.src}">` : ""}<button type="button" class="rm" aria-label="Görseli kaldır">✕</button></div>`).join("");
  setBusy(!!streaming);
}
els.attachRow.onclick = e => {
  const t = e.target.closest(".thumb");
  if (!t) return;
  if (e.target.closest(".rm")) { pending = pending.filter(p => p.id !== t.dataset.id); renderAttachments(); }
  else { const p = pending.find(x => x.id === t.dataset.id); if (p?.src) openLightbox(null, p.src); }
};
// Yapıştırma ve sürükle-bırak ile görsel ekleme
els.input.addEventListener("paste", e => {
  const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith("image/"));
  if (files.length) { e.preventDefault(); addFiles(files); }
});
els.composer.addEventListener("dragover", e => { if ([...e.dataTransfer.types].includes("Files")) { e.preventDefault(); els.composer.classList.add("drop"); } });
els.composer.addEventListener("dragleave", () => els.composer.classList.remove("drop"));
els.composer.addEventListener("drop", e => { e.preventDefault(); els.composer.classList.remove("drop"); addFiles([...e.dataTransfer.files]); });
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
  const ui = e.target.closest(".user-img");
  if (ui) { openLightbox(null, ui.querySelector("img").src); return; }
  const fig = e.target.closest(".svg-out");
  if (fig?.classList.contains("photo-link") && e.target.closest(".another")) {
    const prompt = fig.querySelector("code").textContent, seed = (+fig.dataset.seed + 1 + Math.floor(Math.random() * 999)) % 1000000;
    fig.dataset.seed = seed; photoSeeds.set(prompt, seed);
    fig.querySelector(".pl-open").href = photoUrl(prompt, +fig.dataset.w, +fig.dataset.h, seed);
    fig.querySelector(".pl-open").animate([{ transform: "scale(.97)" }, { transform: "none" }], { duration: 300, easing: "ease-out" });
    toast("Yeni görsel hazır. «Görseli aç»a dokun.");
    return;
  }
  if (fig?.classList.contains("photo")) {
    const img = fig.querySelector("img");
    if (e.target.closest(".img-zoom, .zoom")) { if (fig.classList.contains("loaded")) openLightbox(null, img.src); return; }
    if (e.target.closest(".dl-photo")) { downloadPhoto(img.src); return; }
    if (fig.classList.contains("edited") && e.target.closest(".retry-img")) {
      const src = img.getAttribute("src");
      photoState.delete(src); fig.classList.remove("failed"); fig.querySelector(".ph-err").hidden = true;
      img.src = ""; img.src = src;
      return;
    }
    if (e.target.closest(".another, .retry-img")) {
      const seed = e.target.closest(".another") ? (+img.dataset.seed + 1 + Math.floor(Math.random() * 999)) % 1000000 : +img.dataset.seed;
      const prompt = fig.querySelector("code").textContent, url = photoUrl(prompt, +img.dataset.w, +img.dataset.h, seed);
      img.dataset.seed = seed; photoSeeds.set(prompt, seed); photoState.delete(url);
      fig.classList.remove("loaded", "failed");
      fig.querySelector(".ph-err").hidden = true;
      img.src = "";
      img.src = url;
      return;
    }
  }
  if (fig && e.target.closest(".img-zoom, .zoom")) { openLightbox(fig.querySelector("code").textContent, fig.querySelector("img").src); return; }
  if (fig && e.target.closest(".dl-png")) { downloadPng(fig.querySelector("code").textContent); return; }
  const app = e.target.closest(".app-block[data-app]");
  if (app) {
    const tab = e.target.closest(".app-tab");
    if (tab) {
      const play = tab.dataset.v === "play";
      app.querySelectorAll(".app-tab").forEach(t => { t.classList.toggle("on", t === tab); t.setAttribute("aria-selected", t === tab); });
      app.querySelector(".app-stage").hidden = !play;
      app.querySelector(".app-code").hidden = play;
      app.querySelector(".app-tools .app-restart").hidden = app.querySelector(".app-tools .app-full").hidden = !play;
      return;
    }
    if (e.target.closest(".app-restart")) {
      const f = app.querySelector("iframe");
      if (f) { f.srcdoc = appDoc(appCodes.get(app.dataset.app) || ""); toast("Yeniden başlatıldı"); }
      return;
    }
    if (e.target.closest(".app-full")) {
      const st = app.querySelector(".app-stage");
      if (document.fullscreenElement) { document.exitFullscreen?.(); return; }
      const go = st.requestFullscreen || st.webkitRequestFullscreen;
      Promise.resolve(go ? go.call(st) : Promise.reject()).catch(() => app.classList.toggle("big"));
      return;
    }
    if (e.target.closest(".app-copy")) { copy(appCodes.get(app.dataset.app) || "", e.target.closest(".app-copy")); return; }
  }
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

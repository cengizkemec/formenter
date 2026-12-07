# Formenter

**InFormEnter+ esinli, açık kaynak gelişmiş Firefox form doldurucu.**

[![CI](https://github.com/cengizkemec/formenter/actions/workflows/ci.yml/badge.svg)](https://github.com/cengizkemec/formenter/actions/workflows/ci.yml)
[![Lisans: MIT](https://img.shields.io/badge/lisans-MIT-blue.svg)](LICENSE)
[![Firefox 140+](https://img.shields.io/badge/Firefox-140%2B-ff7139?logo=firefoxbrowser&logoColor=white)](https://www.mozilla.org/firefox/)
[![Mozilla Add-ons](https://img.shields.io/badge/Mozilla%20Add--ons-indir-ff7139?logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/firefox/addon/formenter/)

[English](README.md) · [İndir](https://github.com/cengizkemec/formenter/releases/latest) · [Hata bildir](https://github.com/cengizkemec/formenter/issues)

<img src="docs/menu.png" alt="Demo formunun yanında açılmış Formenter hazır metin menüsü" width="900">

Formenter, seçtiğiniz sitelerdeki düzenlenebilir bir metin alanının üzerine gelince küçük mavi bir Enter (↵) düğmesi gösterir. Düğmeye tıklayın, önceden hazırladığınız metinlerden birini seçin; alana yazılsın. Alan eşleştirmesi veya otomatik form tahmini yoktur: aynı hazır metin menüsü her alanda açılır; böylece bir yanıt, imza, adres veya istediğiniz herhangi bir metni ihtiyacınız olan alana koyabilirsiniz. Yazmaya, sekme değiştirmeye veya hesap açmaya gerek yok.

Klasik **InFormEnter+** akışından esinlenen, temiz odalı, MIT lisanslı bir uygulamadır. Orijinal eklentinin kodu, ikonları veya başka varlıkları kullanılmamıştır; yazarıyla bağlantılı değildir ve onun tarafından onaylanmamıştır.

## Öne çıkanlar

- **Tek tıkla metin** — metin girişleri, şifre alanları ve textarea'ların yanında; iframe içindeki alanlarda da çalışan işaret.
- **Yalnızca üzerine gelince görünen işaret** — düğme, bir alanın üzerine gelene veya alan odaklanana kadar gizli kalır; aynı anda yalnızca bir işaret gösterilir.
- **Site erişimi denetimi** — Formenter'ı her yerde kullanın veya yalnızca listelediğiniz alan adları, etki alanları ya da sayfa desenleriyle sınırlayın.
- **Profiller** — kişisel, iş veya proje metinlerini ayrı profillerde tutun; etkin profili işaret menüsünden, araç çubuğu penceresinden veya seçeneklerden değiştirin.
- **Firefox Sync** — isterseniz profilleri Firefox hesaplarınız arasında eşitleyin. Üçüncü taraf sunucu yok.
- **Çoklu alan doldurma** — bir öğe `~~` ile sırayla birkaç alanı doldurabilir; `Shift` + tıklama geçerli alanın altındaki tüm alanları doldurur.
- **İmleç konumuna ekleme** — `Ctrl` + tıklama, alanın tamamını değiştirmek yerine imleç konumuna ekler veya seçimi değiştirir.
- **Yerleşik şifre üretici** — uzunluk, karakter türleri ve benzer karakterlerden kaçınma seçenekleri. Menüdeki şifre panelini kullanın veya bir satırda `$GeneratePassword$` yazın.
- **Kullanışlı makrolar** — son şifreyi tekrarla, alanın eski metnini kullan, gerektiğinde panoyu oku, rastgele metin ekle, menü öğesini biçimlendir.
- **Türkçe + İngilizce arayüz** — Firefox dilini otomatik izler; seçeneklerden elle de değiştirilebilir.
- **İçe / dışa aktarma** — tüm profilleri ve ayarları okunabilir JSON yedeğiyle taşıyın.
- **Hızlı, yalıtılmış arayüz** — menü shadow root içinde çalışır; sayfa CSS'i menüyü bozamaz.
- **Tasarımdan gizlilik** — telemetri, analiz, reklam, uzaktan kod veya ağ isteği yok. [PRIVACY.md](PRIVACY.md) dosyasına bakın.

## Kurulum

### Mozilla Add-ons (önerilen)

İmzalı ve incelenmiş sürümü [addons.mozilla.org/firefox/addon/formenter](https://addons.mozilla.org/firefox/addon/formenter/) adresinden kurun. Firefox güncellemeleri otomatik alır.

### GitHub sürümü

1. [Son sürümü](https://github.com/cengizkemec/formenter/releases/latest) açın.
2. `formenter-1.2.0.xpi` dosyasını indirin.
3. Dosyayı Firefox'ta açıp kurulumu onaylayın.

Sürüme eklenen XPI, Mozilla tarafından imzalanmış sürümdür; standart Firefox'a kurulur. Bir sürümde yalnızca imzasız ZIP varsa (örneğin yeni sürüm AMO incelemesindeyken) aşağıdaki geçici yükleme yöntemini kullanın.

### Geliştirme / geçici kurulum

1. Depoyu klonlayın.
2. Firefox'ta `about:debugging#/runtime/this-firefox` adresini açın.
3. **Geçici Eklenti Yükle…** düğmesine tıklayıp depodaki `manifest.json` dosyasını seçin.

Eklenti Firefox kapanınca kaldırılır. Geliştirme sürümünü denemenin en hızlı yolu budur.

## Kullanım

1. Herhangi bir metin alanının üzerine gelin veya alana odaklanın. Alanın sağ kenarında mavi bir Enter (↵) düğmesi görünür.
2. Düğmeye tıklayarak menüyü açın.
3. Kayıtlı bir öğe seçin veya **Profile ekle** ile alandaki değeri kaydedin.

Düğmeye sağ tıklarsanız alanların sol tarafına taşınır.

### Site erişimi

Formenter varsayılan olarak tüm web sitelerinde çalışır. Sınırlamak için **Seçenekler → Siteler** bölümünü açın, **Yalnızca seçili siteler** seçeneğini işaretleyin ve istediğiniz siteleri ekleyin. Kabul edilen biçimler:

- `example.com` — yalnızca bu alan adı.
- `*.example.com` — etki alanı ve tüm alt alan adları.
- `https://mail.example.com/*` — yalnızca HTTPS ve yol deseni.
- `https://example.com/inbox/*` — belirli bir yol ve altındaki sayfalar.

Değişiklikler açık sekmelere hemen uygulanır. Araç çubuğu penceresi geçerli sitenin etkin olmadığını söylüyorsa önce seçeneklerden ekleyin.

### Menü eylemleri

| Eylem | Sonuç |
| --- | --- |
| Öğeye tıklama | Geçerli alanı doldurur. Öğe `~~` içeriyorsa sıradaki alanları da sırayla doldurur. |
| `Shift` + tıklama | Geçerli alanı ve aynı formdaki altındaki tüm alanları doldurur. |
| `Ctrl` + tıklama | Alanın tamamını değiştirmek yerine imleç konumuna ekler / seçimi değiştirir. |
| **Profile ekle** | Geçerli alan değeriyle dolu küçük bir düzenleyici açar. |
| `Ctrl` + **Profile ekle** | Geçerli değeri doğrudan etkin profilin en üstüne ekler. |
| **Şifre oluştur** | Kopyala / yenile / kullan düğmeleriyle şifre panelini açar. |
| **Seçenekler…** | Tam profil düzenleyicisini açar. |
| **Etkin** | Alan işaretlerini genel olarak açar / kapatır. |

### Klavye kısayolları

| Kısayol | Eylem |
| --- | --- |
| `Ctrl+0` veya `Ctrl+Shift+0` | Odaklanan alan için işaret menüsünü açar (yalnızca metin alanı odaktayken). |
| `Ctrl+1` … `Ctrl+9` | Etkin profildeki 1. … 9. öğeyi ekler. |
| `Alt+Shift+I` | Odaklanan alan için menüyü açar (`about:addons` → Eklentiyi Yönet → Kısayollar'dan değiştirilebilir). |
| `Alt+Shift+S` | Odaklanan alanı etkin profile kaydeder (değiştirilebilir). |

Formenter, `Ctrl+0` / `Ctrl+1…9` kısayollarını yalnızca bir metin alanı odaktayken yakalar; diğer durumlarda tarayıcı kısayolları normal çalışır.

### Sağ tık menüsü

Bir metin alanına sağ tıklayıp **Formenter** menüsünü açarak:

- öğe menüsünü açabilir,
- alanı etkin profile ekleyebilir,
- oluşturulan bir şifreyi ekleyebilir,
- seçenekleri açabilirsiniz.

## Satır söz dizimi

Profildaki her satır bir menü öğesi olur. Her şey düz metindir ve yazdıkça kaydedilir.

| Söz dizimi | Anlamı | Örnek |
| --- | --- | --- |
| `##` | Eklenecek metni menü adından ayırır. | `1234##Gizli kodum` menüde “Gizli kodum” görünür, alana `1234` yazılır. |
| `@@` | Textarea içinde satır sonu ekler. | `1. satır@@2. satır` |
| `---` | Menüye ayırıcı çizgi ekler. | `---` |
| `~~` | Sıralı alanlar için değerleri ayırır. | `Birinci hazır metin~~İkinci hazır metin` |

### Makrolar

Makrolar öğe eklendiğinde çözümlenir. Birlikte kullanılabilirler.

| Makro | Açıklama |
| --- | --- |
| `$GeneratePassword$` | Seçeneklerdeki varsayılanlarla şifre üretir. |
| `$GeneratePassword,16$` | Etkin karakter türleriyle 16 karakter. |
| `$GeneratePassword,U5,L4,N3$` | Tam olarak 5 büyük, 4 küçük harf ve 3 rakam. |
| `$GeneratePassword,U,L,N,S,X,C$` | Büyük/küçük harf, rakam ve sembol; `X` benzer karakterleri (`O 0 I l 1`) atlar; `C` sonucu panoya kopyalar. |
| `$GeneratePassword,S9!?%*(+=CommaDollar$` | `!?%*(+=,$` kümesinden 9 sembol (`Comma` = `,`, `Dollar` = `$`). |
| `$LastPassword$` | Bu tarayıcı oturumunda üretilen son şifreyi tekrarlar. |
| `$OldText$` | Alanın mevcut metnini ekler; örn. `Merhaba, $OldText$`. |
| `$ClipboardText$` | Pano metnini ekler. Panoya yalnızca bu makro kullanıldığında erişilir. |
| `$RandomText,Saygılarımla,En iyi dileklerimle$` | Rastgele bir varyant ekler. |
| `$Big$`, `$Bold$`, `$Red$`, `$Green$`, `$Blue$` | Yalnızca menü öğesini biçimlendirir; alana yazılmaz. |

Örnek profil:

```text
Merhaba! Size nasıl yardımcı olabilirim?
Saygılarımla,
Adresim: Örnek Mah. 123
---
$GeneratePassword,16$##Şifre oluştur
Birinci hazır metin~~İkinci hazır metin
```

Bir satıra `##` ile kısa menü adı verebilirsiniz (ör. `Merhaba! Size nasıl yardımcı olabilirim?##Karşılama`) veya metnin kendisinin menüde görünmesini sağlayabilirsiniz.

## Profiller ve depolama

- En fazla **64 profil**, profil başına **500 öğe** ve satır başına **2.000 karakter**.
- Profiller varsayılan olarak Firefox'un yerel eklenti depolamasında tutulur.
- **Firefox Sync** açıldığında her profil ayrı bir sync anahtarında saklanır (bir profil ~7,8 KB, tüm profiller 100 KB Sync kotası içinde). Sync açılırken yerel ve eşitlenmiş profiller birleştirilir; kimlik çakışmalarında daha yeni düzenleme kazanır.
- **Profilleri dışa aktar** düğmesi profilleri, etkin profili ve ayarları JSON olarak indirir. **İçe aktar** birleştirme veya değiştirme seçeneği sunar.
- **Tüm verileri sıfırla** yerel profilleri siler, Formenter'ın Firefox Sync verisini temizler ve örnek profili geri yükler.
- Kayıtlı metinler düz metindir. Firefox profilinizde veya Sync hesabınızda görünmesini istemeyeceğiniz sırları kaydetmeyin.

### Verileri silme

Seçeneklerde **Tüm verileri sıfırla** düğmesini kullanın veya eklentiyi kaldırın. Sync açıksa sıfırlama Formenter'ın sync verisini de temizler.

## İzinler

| İzin | Neden gerekli |
| --- | --- |
| Tüm sitelerdeki verilerinize erişim (`<all_urls>`) | Firefox içerik betiğini sayfalara ekler; betik önce geçerli sitenin izinli olup olmadığını kontrol eder, izinliyse metin alanlarının yanına işaret koyar. İzin listesi dışındaki sitelerde alanları okumadan çıkar. Hiçbir veri dışarı gönderilmez. |
| `storage` | Profilleri, ayarları ve isteğe bağlı Firefox Sync verisini saklar. |
| `contextMenus` | Sağ tık **Formenter** menüsünü ekler. |
| `activeTab` | Araç çubuğu penceresinin geçerli sekmede menüyü açmasını sağlar. |
| `clipboardRead` / `clipboardWrite` | Yalnızca `$ClipboardText$` makrosu kullanıldığında, şifre kopyalanırken veya `$GeneratePassword,…,C$` kopyalama istediğinde kullanılır. |

Formenter **veri toplamaz** (`data_collection_permissions: ["none"]`) ve kendine ait bir sunucusu yoktur.

## Uyumluluk

- Masaüstü Firefox **140+**. Gerçek Firefox'ta WebDriver ile uçtan uca test edilir.
- Firefox for Android manifestte en az 142 sürümünü bildirir; ancak arayüz masaüstü için tasarlanmıştır ve otomatik test matrisinin parçası değildir.
- Manifest V3, olay sayfası arka planı; derleme adımı ve uzaktan kod yok.

## Geliştirme

Gereksinimler: Node.js 20+, Firefox 140+, npm.

```bash
git clone https://github.com/cengizkemec/formenter.git
cd formenter
npm install

npm test          # birim + manifest testleri
npm run lint      # web-ext lint (0 hata / 0 uyarı beklenir)
npm run build     # web-ext-artifacts/ altında imzasız ZIP
npm run start     # geçici Firefox profiliyle çalıştır
```

Depoda saf Vanilla JS vardır; çalışma zamanında paketleyici, derleyici veya üretilmiş kod gerekmez.

### Uçtan uca test

E2E testi gerçek Firefox başlatır, derlenmiş ZIP'i geçici olarak kurar ve işaret menüsünü, tek/çok alan doldurmayı, Shift/Ctrl davranışını, şifre makrosunu, profile eklemeyi, seçeneklerde otomatik kaydı, dil değişimini, Sync açma/kapamayı ve araç çubuğu penceresini doğrular. Ayrıca `docs/` altındaki ekran görüntülerini üretir. Yalnızca DOM otomasyonu için test paketinde shadow root açık hale getirilir; üretim paketi kapalı shadow root kullanır.

```bash
node node_modules/web-ext/bin/web-ext.js build
node tests/e2e.mjs
npm run test:production   # üretim ZIP'i + kapalı shadow root + Ctrl+1
```

Windows'ta Firefox'u `C:\Program Files\Mozilla Firefox\firefox.exe` konumunda bekler ve geckodriver'ı Selenium Manager ile indirir. Diğer sistemlerde test dosyalarındaki `firefoxBinary` değerini değiştirin.

### Sürüm imzalama

Mozilla imzalama için AMO API anahtarı ve gizli anahtarı gerekir. Bunları ortam değişkenlerinde tutun; depoya asla eklemeyin.

```powershell
$env:WEB_EXT_API_KEY = "user:12345678:123"
$env:WEB_EXT_API_SECRET = "…"
npm run sign:listed      # genel AMO listesine güncelleme gönder
npm run sign:unlisted    # kendi dağıtımınız için XPI (AMO listesine gönderilmez)
```

İmzalı XPI `web-ext-artifacts/` altına yazılır. Sürüm numarası `manifest.json` ile aynı olmalıdır; AMO var olan bir sürümü kabul etmez.

### Proje yapısı

```text
manifest.json          Firefox MV3 manifesti ve kısayollar
background.js          depolama, Firefox Sync, sağ tık menüleri, tarayıcı komutları
content.js             alan işaretleri, menü arayüzü, ekleme mantığı
content-style.js       shadow-root CSS'i
shared/core.js         profil modeli, satır ayrıştırıcı, makrolar, şifre üretici
shared/i18n.js         Türkçe + İngilizce arayüz metinleri
options/               tam profil düzenleyici ve ayarlar
popup/                 araç çubuğu penceresi
_locales/              manifest yerelleştirmesi (en, tr)
icons/                 özgün Formenter ikonları (scripts/make-icons.js üretir)
tests/                 birim testleri + gerçek Firefox E2E testi
store/                 AMO liste metadata'sı (eklenti paketine dahil edilmez)
```

Sürüm numarası `manifest.json` ve `package.json` içinde tutulur; `shared/core.js` çalışma zamanında sürümü manifestten okur.

## Katkı

Hata bildirimleri, çeviriler ve pull request'ler memnuniyetle karşılanır. PR açmadan önce [CONTRIBUTING.md](CONTRIBUTING.md) dosyasını okuyun. Güvenlik sorunları için herkese açık issue yerine GitHub'ın özel güvenlik bildirimi kanalını kullanın.

## Lisans

[MIT](LICENSE) © 2026 cengizkemec.

## Yasal not

Formenter bağımsız bir projedir. **InFormEnter+**, Mykola Onyshchuk'un ayrı bir eklentisinin adıdır. Bu proje o yazarla bağlantılı değildir, onun tarafından desteklenmez veya onaylanmaz. Orijinal kod ve varlıklar kullanılmamıştır; ad yalnızca ilham alınan akışı tanımlamak için anılmıştır.

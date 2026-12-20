# Formenter Privacy Policy / Gizlilik Politikası

**Last updated / Son güncelleme:** 2026-12-20

## English

Formenter is an open-source Firefox extension that saves reusable text snippets and inserts them into form fields on the user's device.

### What Formenter stores

- Profile names and snippet lines that you create.
- Usage counters for your snippets (how many times each snippet was inserted and when it was last used), so the most-used texts can be suggested first. These counters are stored in the profile and are included in Firefox Sync and JSON exports.
- The active profile and your settings (marker visibility, inline suggestions, language, password options, sync preference, and the optional site allowlist).
- The last generated password for the current browser session, in Firefox's in-memory session storage. It is never written to disk by Formenter and disappears when the browser session ends.

If you enable **Firefox Sync**, profile data is stored in your Firefox Sync account so Firefox can sync it to your other installations. That data is handled by Mozilla under the [Firefox Privacy Notice](https://www.mozilla.org/privacy/firefox/). Formenter does not operate a server and does not receive a copy of synced data.

### What Formenter does not do

- No telemetry, analytics, crash reporting, advertising, or tracking.
- No network requests to the developer or to third parties.
- No remote code, no `eval`, no external scripts or fonts.
- No sale or sharing of data.
- No collection of browsing history, keystrokes, or form data beyond the local extension functionality described here.

### Clipboard access

Formenter reads the clipboard only when an inserted snippet uses the `$ClipboardText$` macro. It writes to the clipboard only when you copy a generated password or when a `$GeneratePassword,…,C$` macro requests a copy. Clipboard content is not stored or transmitted.

### Website access

Firefox grants the extension access to web pages so it can find text inputs, show the small marker, and insert the text you choose. This processing happens locally in your browser. Field values are never sent anywhere; they are only read locally when you open the menu, save a field to a profile, use `$OldText$`, or match your prepared texts against what you type while inline suggestions are enabled. Typed text is not stored or transmitted by the suggestion feature.

If you enable **Only selected websites**, the content script checks the current address first. On a site that is not in your list it exits without scanning fields or reading values.

### Password generation

Passwords are generated locally with the browser's Web Crypto API. The last generated password is kept only in session storage so `$LastPassword$` can repeat it during the same browser session. If you save a password in a profile snippet, it is stored like any other snippet (and synced if Firefox Sync is enabled).

### Data deletion

- Use **Reset all data** in Formenter's options to delete all profiles, clear Formenter's Firefox Sync data, and restore the sample profile.
- Removing the extension deletes its local storage.
- To remove synced data, use the reset button or delete the data through your Firefox Sync account.

### Mozilla Add-ons data collection declaration

Formenter declares:

```json
"browser_specific_settings": {
  "gecko": {
    "data_collection_permissions": {
      "required": ["none"]
    }
  }
}
```

This means the developer does not collect or transmit user data.

### Contact

Questions or privacy concerns: open an issue at
<https://github.com/cengizkemec/formenter/issues>.

## Türkçe

Formenter, yeniden kullanılabilir metin parçalarını saklayan ve bunları kullanıcının cihazında form alanlarına ekleyen açık kaynak bir Firefox eklentisidir.

### Formenter neleri saklar?

- Oluşturduğunuz profil adları ve metin satırları.
- Metinlerinizin kullanım sayaçları (her metnin kaç kez eklendiği ve en son ne zaman kullanıldığı); böylece en sık kullanılan metinler önce önerilebilir. Bu sayaçlar profilde saklanır ve Firefox Sync ile JSON dışa aktarmalarına dahil edilir.
- Etkin profil ve ayarlarınız (işaret görünürlüğü, satır içi öneriler, dil, şifre seçenekleri, eşitleme tercihi ve isteğe bağlı site izin listesi).
- Geçerli tarayıcı oturumu için son oluşturulan şifre; Firefox'un bellek içi oturum depolamasında tutulur, Formenter tarafından diske yazılmaz ve oturum bitince kaybolur.

**Firefox Sync** açarsanız profil verileri, Firefox'un diğer kurulumlarınıza eşitleyebilmesi için Firefox Sync hesabınızda saklanır. Bu veriler Mozilla tarafından [Firefox Gizlilik Bildirimi](https://www.mozilla.org/privacy/firefox/) kapsamında işlenir. Formenter bir sunucu işletmez ve eşitlenen verilerin bir kopyasını almaz.

### Formenter neleri yapmaz?

- Telemetri, analiz, çökme raporu, reklam veya izleme yok.
- Geliştiriciye veya üçüncü taraflara ağ isteği yok.
- Uzaktan kod, `eval`, harici betik veya yazı tipi yok.
- Veri satışı veya paylaşımı yok.
- Burada açıklanan yerel eklenti işlevi dışında tarama geçmişi, tuş vuruşları veya form verisi toplanmaz.

### Pano erişimi

Formenter panoyu yalnızca eklenen bir öğe `$ClipboardText$` makrosunu kullandığında okur. Panoya yalnızca oluşturulan bir şifreyi kopyaladığınızda veya `$GeneratePassword,…,C$` makrosu kopyalama istediğinde yazar. Pano içeriği saklanmaz veya iletilmez.

### Web sitelerine erişim

Firefox, eklentiye metin alanlarını bulması, küçük işareti göstermesi ve seçtiğiniz metni eklemesi için web sayfalarına erişim verir. Bu işlem tarayıcınızda yerel olarak gerçekleşir. Alan değerleri hiçbir yere gönderilmez; yalnızca menüyü açtığınızda, bir alanı profile kaydettiğinizde, `$OldText$` kullandığınızda veya satır içi öneriler açıkken hazır metinlerinizi yazdığınız metinle eşleştirirken yerel olarak okunur. Yazdığınız metin öneri özelliği tarafından saklanmaz veya iletilmez.

**Yalnızca seçili siteler** seçeneğini açarsanız içerik betiği önce geçerli adresi kontrol eder. Listede olmayan bir sitede alanları taramadan ve değerleri okumadan çıkar.

### Şifre üretimi

Şifreler tarayıcının Web Crypto API'siyle yerel olarak üretilir. Son oluşturulan şifre, `$LastPassword$` makrosunun aynı oturumda tekrarlanabilmesi için yalnızca oturum depolamasında tutulur. Bir şifreyi profil satırında kaydederseniz, diğer metinler gibi saklanır (ve Firefox Sync açıksa eşitlenir).

### Verileri silme

- Formenter seçeneklerinde **Tüm verileri sıfırla** ile tüm profilleri silip Formenter'ın Firefox Sync verisini temizleyebilir ve örnek profili geri yükleyebilirsiniz.
- Eklentiyi kaldırmak yerel depolamayı siler.
- Eşitlenmiş verileri kaldırmak için sıfırlama düğmesini kullanın veya verileri Firefox Sync hesabınız üzerinden silin.

### Mozilla Add-ons veri toplama beyanı

Formenter, hiçbir veri toplamadığını beyan eder (`data_collection_permissions: ["none"]`).

### İletişim

Sorular veya gizlilik endişeleri için:
<https://github.com/cengizkemec/formenter/issues>

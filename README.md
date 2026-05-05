# Öğretmen Randevu Sitesi

Tamamen statik (HTML + CSS + JS) bir okul veli görüşmesi randevu sistemi. Sunucuya ihtiyaç yoktur — `index.html` dosyasına çift tıklayarak ya da herhangi bir statik web sunucusunda barındırarak çalıştırabilirsiniz.

## Çalıştırma

İki seçenek:

1. **Doğrudan aç:** `index.html` dosyasına çift tıklayın. Tarayıcıda açılır.
2. **Yerel sunucu (önerilen):** Klasörde bir terminal açıp basit bir statik sunucu çalıştırın:
   - Python: `python -m http.server 8000` → tarayıcıda `http://localhost:8000`
   - Node: `npx serve` ya da `npx http-server`

## Özelleştirme

Tüm ayarlar `js/config.js` dosyasındadır.

### Öğretmen isimlerini ekleme/düzenleme

İki yol var:

**1) Yönetici panelinden (kalıcı, kolay):**
- Sayfada `Yönetici` sekmesine tıklayın.
- Şifreyi girin (varsayılan: `okul2026`).
- `Öğretmenler` sekmesinde her satırın ad ve branş alanını düzenleyip `Kaydet`'e basın.
- Liste tarayıcının `localStorage`'ına yazılır; sayfayı yenilediğinizde de orada kalır.

**2) `js/config.js` dosyasından (varsayılan değişir):**
- `defaultTeachers` listesindeki `name` ve `branch` alanlarını düzenleyin.
- Bu, yönetici listeyi hiç düzenlememişse kullanılan varsayılan listedir.

### Yönetici şifresini değiştirme

`js/config.js` dosyasında:

```js
adminPassword: "okul2026",
```

satırındaki değeri değiştirin. (Not: Statik sitede gerçek bir şifre koruması mümkün değildir — kaynak koduna bakan herkes görebilir. Sadece kazara erişimi engeller.)

### Saatler / randevu süresi

Aynı dosyada `slotMinutes` (dakika) ve `sessions` (sabah/öğleden sonra başlangıç-bitiş) değerleri değiştirilebilir. Slotlar bu ayarlardan otomatik üretilir.

## Önemli sınırlamalar

- **Veriler tarayıcıda tutulur (localStorage).** Yani:
  - Veliler kendi telefonlarından randevu alırsa, bu randevu okuldaki bilgisayarda görünmez.
  - Site, **tek bir okul cihazından** (resepsiyondaki tablet/PC) kullanılmak üzere tasarlanmıştır.
  - Tarayıcı verisi temizlenirse ya da farklı bir tarayıcı/cihaz açılırsa randevular kaybolur.
- Yedek için yönetici panelindeki **JSON İndir** butonunu kullanabilirsiniz.
- Çoklu cihaz / online paylaşım için Firebase, Supabase, Google Sheets gibi bir veri kaynağı eklemek gerekir (bu sürümde yok).

## Dosyalar

```
index.html
css/
  styles.css       — mavi-beyaz tema, responsive
js/
  config.js        — okul saatleri, öğretmen listesi, şifre
  storage.js       — localStorage okuma/yazma
  slots.js         — slot üretimi, tarih biçimleme
  booking.js       — randevu oluşturma/sorgulama/iptal
  admin.js         — yönetici girişi ve veri filtreleri
  app.js           — UI render, hash router, sihirbaz adımları
```

## Akış

1. **Anasayfa** — bilgilendirme + CTA.
2. **Randevu Al** — 4 adımlı sihirbaz: öğretmen → gün → saat → form.
3. **Randevumu Sorgula** — telefon numarasıyla kayıtlı randevuları görüntüleme + iptal.
4. **Yönetici** — şifre girişi, tüm randevular tablosu (filtre/sil/JSON dışa aktarım), öğretmen yönetimi.

## Kurallar

- Bir telefon numarası bir öğretmenden **en fazla bir** randevu alabilir (farklı öğretmenlerden alabilir).
- Aynı öğretmenin aynı slotunu iki kişi alamaz; ilk gelen kazanır.
- Geçmiş slotlar ve hafta sonları gösterilmez.

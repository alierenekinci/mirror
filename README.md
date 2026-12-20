# InstaTakip

Instagram'dan indirdiğin veri dosyasını (ZIP) yükle; **takipçilerini, takip ettiklerini, seni geri takip etmeyenleri, hayranlarını ve karşılıklı takipleri** anında gör.

> 🔒 **Tüm işlem tarayıcında yapılır.** Uygulamanın bir arka ucu yoktur; dosyaların hiçbir sunucuya yüklenmez, hiçbir yere kaydedilmez. Sekmeyi kapattığında veriler bellekten silinir.

## Özellikler

- ZIP, açılmış klasör veya tek tek `.html` / `.json` dosyası yükleme (sürükle-bırak destekli)
- Instagram'ın **HTML ve JSON** dışa aktarım biçimleri, eski ve yeni şablonlar, Türkçe/İngilizce tarihler
- Geri takip etmeyenler · Hayranların · Karşılıklı · Takipçiler · Takip edilenler
- Varsa ek listeler: bekleyen istekler, yakın arkadaşlar, engellenenler, kısıtlananlar, yakında takipten çıktıkların…
- **Eski bir yedekle karşılaştırma:** seni takipten çıkanlar, yeni takipçiler, senin takipten çıktıkların
- Arama, sıralama (tarih / alfabetik), panoya kopyalama, CSV indirme
- Açık / koyu tema, mobil uyumlu

## Gizlilik nasıl garanti ediliyor?

- ZIP, [JSZip](https://stuk.github.io/jszip/) ile tarayıcıda açılır; HTML'ler tarayıcının `DOMParser`'ı ile ayrıştırılır.
- Docker imajındaki nginx, `Content-Security-Policy: connect-src 'none'` başlığı gönderir: sayfa **hiçbir sunucuya** (kendi sunucusu dahil) `fetch`/XHR isteği atamaz.
- nginx erişim günlüğü kapalıdır, istek gövdesi 1 KB ile sınırlıdır; sunucu yalnızca statik dosya servis eder.
- `localStorage`'da sadece tema tercihi tutulur.

## Instagram verilerini indirme

1. Instagram → Ayarlar → **Hesaplar Merkezi**
2. **Bilgilerin ve izinlerin** → **Bilgilerini indir**
3. **Bilgilerinin bir kısmı** → yalnızca **Takipçiler ve takip edilenler**
4. **Cihaza indir** → Tarih aralığı: **Tüm zamanlar**, Biçim: **HTML** veya **JSON**
5. E-postayla gelen ZIP'i uygulamaya bırak.

## Çalıştırma

### Docker

```bash
docker compose up -d --build
# http://localhost:8080
```

veya

```bash
docker build -t insta-takip .
docker run -d -p 8080:80 insta-takip
```

### Geliştirme

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # ayrıştırıcı testleri
npm run build    # dist/ — herhangi bir statik barındırmaya koyulabilir
```

## Teknolojiler

TypeScript · React · Vite · Tailwind CSS v4 · daisyUI 5 · JSZip · lucide-react · nginx

## Lisans

MIT — Instagram veya Meta ile bağlantılı değildir.

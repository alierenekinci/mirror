# mirror

**https://mirror.alierenekinci.com**

Instagram'dan indirdiğin veri dosyasını (ZIP) yükle; **takipçilerini, takip ettiklerini, seni geri takip etmeyenleri, hayranlarını ve karşılıklı takipleri** anında gör.

> 🔒 **Tüm işlem tarayıcında yapılır.** Uygulamanın bir arka ucu yoktur; dosyaların hiçbir sunucuya yüklenmez, hiçbir yere kaydedilmez. Sekmeyi kapattığında veriler bellekten silinir.

## Özellikler

**Takip**
- Geri takip etmeyenler · Hayranların · Karşılıklı · Takipçiler · Takip edilenler
- Bekleyen/gelen istekler, engellenenler, kaldırılan öneriler, yakında takipten çıktıkların…
- Her hesabın yanında seninle olan etkileşim sayısı; "en çok etkileşim" sıralaması
- **Eski bir yedekle karşılaştırma:** seni takipten çıkanlar, yeni takipçiler

**Etkileşim**
- Gönderi/hikâye beğenileri, yorumlar, hikâye tepkileri ve izlemeleri; aylık grafik
- En çok etkileştiğin hesaplar (türe göre filtrelenebilir)
- **Tek taraflı ilgi:** etkileştiğin ama seni takip etmeyenler
- **Hiç etkileşmediklerin:** takip ettiğin ama hiç etkileşime girmediğin hesaplar

**Mesajlar** *(mesaj içerikleri okunmaz; yalnızca gönderen ve zaman sayılır)*
- Toplam/gönderilen/alınan, aylık grafik, günün saatleri, haftanın günleri
- En çok yazıştığın kişiler ve konuşmadaki payın

**Threads**
- Threads takipçi/takip listeleri ayrı sekmede

**Genel**
- ZIP, klasör ya da tek tek HTML/JSON; HTML ve JSON biçimleri, Türkçe/İngilizce dışa aktarımlar
- ZIP'in tamamı belleğe alınmaz (zip.js); medya hiç açılmaz. 400 MB'lık bir dışa aktarım ~5 sn
- Arama, sıralama, kopyalama, CSV; açık/koyu tema; mobil uyumlu

## Gizlilik nasıl garanti ediliyor?

- ZIP, [zip.js](https://gildas-lormeau.github.io/zip.js/) ile tarayıcıda açılır; HTML'ler tarayıcının `DOMParser`'ı ile ayrıştırılır.
- Derlenen sayfaya `Content-Security-Policy: connect-src 'none'` kuralı gömülüdür (Docker'daki nginx ayrıca başlık olarak da gönderir): sayfa **hiçbir sunucuya** (kendi sunucusu dahil) `fetch`/XHR isteği atamaz. Bu sayede GitHub Pages gibi başlık ayarlanamayan yerlerde de koruma sürer.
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
docker build -t mirror .
docker run -d -p 8080:80 mirror
```

### GitHub Pages

`main` dalına her push'ta `.github/workflows/pages.yml` siteyi derleyip yayınlar. Bir kez yapılacaklar:

1. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. Özel alan adı için DNS'te: `mirror` → `CNAME` → `alierenekinci.github.io` (alan adı `public/CNAME` dosyasında)
3. Settings → Pages'te alan adı doğrulandıktan sonra **Enforce HTTPS**'i işaretle

Kendi alan adın yoksa `public/CNAME` dosyasını sil; site `kullanici.github.io/repo/` altında da çalışır (göreli yollar).

### Geliştirme

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # ayrıştırıcı testleri
npm run build    # dist/ — herhangi bir statik barındırmaya koyulabilir
```

## Teknolojiler

TypeScript · React · Vite · Tailwind CSS v4 · shadcn/ui (Radix) · Recharts · zip.js · lucide-react · nginx

## Neden kullanıcı adıyla çalışmıyor?

Instagram takipçi listelerini giriş yapmadan göstermez. Otomatik çekmek ya şifre ister ya da Instagram kurallarına aykırı bir kazıma sunucusu; ikisi de hesabı riske atar ve veriyi üçüncü bir sunucuya taşır. Resmî dışa aktarım hem doğru hem güvenli.

## Lisans

MIT — Instagram veya Meta ile bağlantılı değildir.

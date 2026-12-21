import { ChevronDown, EyeOff, KeyRound, ServerOff } from "lucide-react";
import Dropzone from "./Dropzone";

const FEATURES = [
  { icon: ServerOff, title: "Sunucu yok", text: "Dosyan tarayıcında açılır. Uygulamanın bir arka ucu bile yok." },
  { icon: KeyRound, title: "Şifre yok", text: "Instagram’a giriş yapmaz, hesabını riske atmaz." },
  { icon: EyeOff, title: "İz yok", text: "Veriler yalnızca bu sekmede durur, kapatınca silinir." },
];

const STEPS = [
  <>Instagram’da <b>Ayarlar → Hesaplar Merkezi</b>’ni aç.</>,
  <><b>Bilgilerin ve izinlerin → Bilgilerini indir</b>’e dokun.</>,
  <><b>Bilgilerinin bir kısmı</b>’nı seç, <b>Takipçiler ve takip edilenler</b>’i işaretle. Etkileşim ve mesaj istatistikleri için tüm bilgileri seçebilirsin.</>,
  <><b>Cihaza indir</b> → Tarih aralığı <b>Tüm zamanlar</b>, biçim <b>HTML</b> ya da <b>JSON</b>.</>,
  <>E-postayla gelen ZIP dosyasını yukarıya bırak.</>,
];

const FAQ = [
  {
    q: "Sadece kullanıcı adı yazarak kullanamaz mıyım?",
    a: "Hayır. Instagram, takipçi listelerini giriş yapmadan göstermiyor; herkese açık profillerde bile bu liste yalnızca oturum açmış kullanıcılara ve sayfa sayfa açılıyor. Bunu otomatik çekmek için ya senin şifren ya da Instagram’ın kurallarına aykırı bir veri kazıma sunucusu gerekir. İkisi de hesabını riske atar ve verilerini başkasının sunucusuna taşır. Instagram’ın kendi resmî dışa aktarımı hem en doğru hem de en güvenli yol.",
  },
  {
    q: "Verilerim gerçekten bir yere gitmiyor mu?",
    a: "Gitmiyor. Sayfa, tarayıcının sunucuya istek göndermesini yasaklayan bir güvenlik başlığıyla (CSP connect-src 'none') yayınlanıyor. İstersen tarayıcının geliştirici araçlarındaki Ağ sekmesinden kendin de kontrol edebilirsin.",
  },
  {
    q: "Dosya çok büyük, sorun olur mu?",
    a: "Olmaz. ZIP’in tamamı belleğe alınmıyor; fotoğraf ve videolar hiç açılmıyor, yalnızca gerekli HTML/JSON dosyaları okunuyor. Yüzlerce MB’lık dışa aktarımlar birkaç saniyede işleniyor.",
  },
  {
    q: "Mesajlarım okunuyor mu?",
    a: "Hayır. Mesaj istatistikleri için yalnızca gönderen adı ve zaman sayılıyor; mesaj metinleri hiç işlenmiyor ve gösterilmiyor.",
  },
];

export default function Welcome({ onFiles }: { onFiles: (f: File[]) => void }) {
  return (
    <div className="flex flex-col gap-20 pb-10">
      <section className="mx-auto max-w-3xl pt-8 text-center sm:pt-16">
        <h1 className="text-5xl font-semibold tracking-[-0.035em] text-balance sm:text-7xl">
          Kim seni geri <br className="hidden sm:block" />
          takip etmiyor.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-balance text-muted-foreground sm:text-xl">
          Instagram verini yükle. Takipçilerini, etkileşimlerini ve mesajlaşma alışkanlıklarını saniyeler içinde gör.
          Hepsi kendi cihazında.
        </p>
      </section>

      <section className="mx-auto w-full max-w-2xl">
        <Dropzone onFiles={onFiles} />
      </section>

      <section className="grid gap-10 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="text-center">
            <f.icon className="mx-auto size-7 text-primary" strokeWidth={1.6} />
            <h3 className="mt-3 text-lg font-semibold tracking-tight">{f.title}</h3>
            <p className="mx-auto mt-1 max-w-60 text-[15px] text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto w-full max-w-2xl">
        <h2 className="text-center text-3xl font-semibold tracking-tight">Verini nasıl indirirsin?</h2>
        <ol className="mt-8 overflow-hidden rounded-3xl bg-card ring-1 ring-black/[0.04] dark:ring-white/[0.06]">
          {STEPS.map((s, i) => (
            <li key={i} className="flex gap-4 border-b border-border/70 px-6 py-4 last:border-0">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-[13px] font-semibold text-primary-foreground">
                {i + 1}
              </span>
              <span className="pt-0.5 text-[15px] [&_b]:font-semibold">{s}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-center text-[13px] text-muted-foreground">
          Instagram dosyayı hazırlamayı genelde birkaç dakika ile birkaç saat arasında bitiriyor.
        </p>
      </section>

      <section className="mx-auto w-full max-w-2xl">
        <h2 className="text-center text-3xl font-semibold tracking-tight">Sık sorulanlar</h2>
        <div className="mt-8 overflow-hidden rounded-3xl bg-card ring-1 ring-black/[0.04] dark:ring-white/[0.06]">
          {FAQ.map((f) => (
            <details key={f.q} className="group border-b border-border/70 last:border-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-[15px] font-medium [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="px-6 pb-5 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}

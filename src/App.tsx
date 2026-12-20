import { useState } from "react";
import { EyeOff, Lock, ServerOff } from "lucide-react";
import Header from "./components/Header";
import Dropzone from "./components/Dropzone";
import Dashboard from "./components/Dashboard";
import { parseFiles } from "./lib/parser";
import type { ParsedExport } from "./lib/types";

function hasData(p: ParsedExport) {
  return Object.keys(p.lists).length > 0;
}

const NO_DATA =
  "Takipçi / takip edilen dosyası bulunamadı. ZIP içinde connections/followers_and_following klasörü olmalı.";

export default function App() {
  const [data, setData] = useState<ParsedExport | null>(null);
  const [older, setOlder] = useState<ParsedExport | null>(null);
  const [busy, setBusy] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(files: File[]) {
    setBusy(true);
    setError(null);
    try {
      const parsed = await parseFiles(files);
      if (!hasData(parsed)) setError(NO_DATA);
      else setData(parsed);
    } catch (e) {
      setError(`Dosya okunamadı: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  }

  async function loadOlder(files: File[]) {
    setComparing(true);
    setError(null);
    try {
      const parsed = await parseFiles(files);
      if (!hasData(parsed)) setError(NO_DATA);
      else setOlder(parsed);
    } catch (e) {
      setError(`Dosya okunamadı: ${(e as Error).message}`);
    } finally {
      setComparing(false);
    }
  }

  function reset() {
    setData(null);
    setOlder(null);
    setError(null);
  }

  return (
    <div className="flex min-h-screen flex-col bg-base-200/30">
      <Header onReset={reset} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {error && (
          <div role="alert" className="alert alert-error alert-soft mb-6">
            <span>{error}</span>
            <button className="btn btn-ghost btn-xs" onClick={() => setError(null)}>
              Kapat
            </button>
          </div>
        )}

        {data ? (
          <Dashboard
            data={data}
            older={older}
            onCompare={loadOlder}
            clearCompare={() => setOlder(null)}
            comparing={comparing}
            onReset={reset}
          />
        ) : (
          <Welcome busy={busy} onFiles={load} />
        )}
      </main>
      <footer className="footer footer-center p-6 text-xs opacity-60">
        <p>
          Açık kaynak · Instagram ile bağlantılı değildir · Verilerin cihazından hiçbir yere gönderilmez.
        </p>
      </footer>
    </div>
  );
}

function Welcome({ busy, onFiles }: { busy: boolean; onFiles: (f: File[]) => void }) {
  return (
    <div className="flex flex-col gap-10">
      <section className="mx-auto max-w-2xl text-center">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
          Seni kim <span className="ig-text">geri takip etmiyor?</span>
        </h1>
        <p className="mt-4 text-lg opacity-75">
          Instagram'dan indirdiğin veri dosyasını yükle; takipçilerini, takip ettiklerini ve seni geri takip
          etmeyenleri anında gör. Şifre yok, giriş yok, sunucu yok.
        </p>
      </section>

      <section className="mx-auto w-full max-w-3xl">
        <Dropzone onFiles={onFiles} busy={busy} />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: <ServerOff className="size-6" />, t: "Sunucuya yükleme yok", d: "Dosyalar tarayıcında açılır ve işlenir; uygulamanın bir arka ucu bile yok." },
          { icon: <Lock className="size-6" />, t: "Şifren gerekmez", d: "Instagram hesabına giriş yapmaz, API kullanmaz. Hesabın risk altında değil." },
          { icon: <EyeOff className="size-6" />, t: "Hiçbir şey kaydedilmez", d: "Veriler sadece sekmenin belleğinde durur; sekmeyi kapatınca kaybolur." },
        ].map((f) => (
          <div key={f.t} className="card border border-base-300 bg-base-100">
            <div className="card-body p-5">
              <div className="text-primary">{f.icon}</div>
              <h3 className="font-semibold">{f.t}</h3>
              <p className="text-sm opacity-70">{f.d}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="card border border-base-300 bg-base-100">
        <div className="card-body">
          <h2 className="card-title">Verilerini Instagram'dan nasıl indirirsin?</h2>
          <ul className="steps steps-vertical">
            <li className="step step-primary">Instagram → Ayarlar → <b>Hesaplar Merkezi</b>'ni aç.</li>
            <li className="step step-primary"><b>Bilgilerin ve izinlerin</b> → <b>Bilgilerini indir</b>'e gir.</li>
            <li className="step step-primary">
              <b>Bilgilerinin bir kısmı</b>'nı seç ve sadece <b>Takipçiler ve takip edilenler</b>'i işaretle.
            </li>
            <li className="step step-primary">
              <b>Cihaza indir</b> → Tarih aralığı: <b>Tüm zamanlar</b>, Biçim: <b>HTML</b> veya <b>JSON</b>.
            </li>
            <li className="step step-primary">Hazır olduğunda gelen e-postadaki ZIP'i indir ve yukarıya bırak.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}

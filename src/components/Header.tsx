import { useEffect, useState } from "react";
import { Moon, ShieldCheck, Sun } from "lucide-react";

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

function initialTheme(): "light" | "dark" {
  try {
    const saved = localStorage.getItem("theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* depolama yoksa sorun değil */
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export default function Header({ onReset }: { onReset?: () => void }) {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* yok say */
    }
  }, [theme]);

  return (
    <header className="navbar sticky top-0 z-30 border-b border-base-300 bg-base-100/80 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-2">
        <button className="flex items-center gap-2" onClick={onReset} title="Ana sayfa">
          <img src="/favicon.svg" alt="" className="size-8" />
          <span className="text-lg font-bold">
            Insta<span className="ig-text">Takip</span>
          </span>
        </button>
        <div className="flex-1" />
        <div
          className="tooltip tooltip-bottom hidden sm:block"
          data-tip="Dosyaların hiçbir sunucuya yüklenmez, her şey tarayıcında işlenir."
        >
          <span className="badge badge-success badge-soft gap-1">
            <ShieldCheck className="size-3.5" /> %100 tarayıcıda
          </span>
        </div>
        <a
          className="btn btn-ghost btn-sm btn-square"
          href="https://github.com/alierenekinci/insta-takip"
          target="_blank"
          rel="noreferrer noopener"
          aria-label="GitHub"
        >
          <GithubIcon />
        </a>
        <button
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Tema değiştir"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
      </div>
    </header>
  );
}

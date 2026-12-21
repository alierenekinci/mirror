import { useEffect, useState } from "react";
import { Moon, ShieldCheck, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

function initialDark(): boolean {
  try {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
  } catch {
    /* depolama yoksa sorun değil */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function GithubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-[18px]" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export default function Header({ onHome }: { onHome?: () => void }) {
  const [dark, setDark] = useState(initialDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {
      /* yok say */
    }
  }, [dark]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-5">
        <button onClick={onHome} className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em]" aria-label="mirror ana sayfa">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-7" />
          mirror
        </button>
        <div className="flex-1" />
        <span
          className="hidden items-center gap-1.5 text-[13px] text-muted-foreground sm:inline-flex"
          title="Dosyaların hiçbir sunucuya gönderilmez; her şey tarayıcında işlenir."
        >
          <ShieldCheck className="size-4 text-success" /> Cihazında işlenir
        </span>
        <Button variant="ghost" size="icon-sm" asChild>
          <a href="https://github.com/alierenekinci/mirror" target="_blank" rel="noreferrer noopener" aria-label="GitHub">
            <GithubIcon />
          </a>
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Tema değiştir" onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </Button>
      </div>
    </header>
  );
}

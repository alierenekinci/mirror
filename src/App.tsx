import { Suspense, lazy, useMemo, useState } from "react";

// Grafikli bölümler ayrı paket olarak, ilk açılışta yüklenmez.
const InteractionsSection = lazy(() => import("@/components/InteractionsSection"));
const MessagesSection = lazy(() => import("@/components/MessagesSection"));
import { AtSign, Heart, MessageCircle, RotateCcw, Users } from "lucide-react";
import Header from "@/components/Header";
import Welcome from "@/components/Welcome";
import FollowSection from "@/components/FollowSection";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { parseFiles } from "@/lib/parser";
import type { Lists, ParsedExport } from "@/lib/types";
import { fmt } from "@/lib/utils";

const hasLists = (l: Lists) => Object.values(l).some((v) => v?.length);
const hasData = (p: ParsedExport) => hasLists(p.lists) || hasLists(p.threads) || !!p.interactions || !!p.messages;

const NO_DATA =
  "Bu dosyada takip, etkileşim ya da mesaj verisi bulunamadı. Instagram’ın “Bilgilerini indir” ile oluşturduğu ZIP dosyasını yüklediğinden emin ol.";

export default function App() {
  const [data, setData] = useState<ParsedExport | null>(null);
  const [older, setOlder] = useState<Lists | null>(null);
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(files: File[], onDone: (p: ParsedExport) => void) {
    setError(null);
    setProgress({ label: "Dosya açılıyor", pct: 0 });
    try {
      const parsed = await parseFiles(files, (label, done, total) => setProgress({ label, pct: (done / total) * 100 }));
      if (!hasData(parsed)) setError(NO_DATA);
      else onDone(parsed);
    } catch (e) {
      setError(`Dosya okunamadı: ${(e as Error).message}`);
    } finally {
      setProgress(null);
    }
  }

  function reset() {
    setData(null);
    setOlder(null);
    setError(null);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header onHome={reset} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        {error && (
          <div role="alert" className="mb-6 flex items-start justify-between gap-3 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span>{error}</span>
            <button className="font-medium" onClick={() => setError(null)}>
              Kapat
            </button>
          </div>
        )}
        {progress ? (
          <Loading {...progress} />
        ) : data ? (
          <Dashboard
            data={data}
            older={older}
            onCompare={(f) => run(f, (p) => setOlder(p.lists))}
            clearCompare={() => setOlder(null)}
            onReset={reset}
          />
        ) : (
          <Welcome onFiles={(f) => run(f, setData)} />
        )}
      </main>
      <footer className="border-t border-border/60 py-6 text-center text-xs text-muted-foreground">
        Açık kaynak · Instagram veya Meta ile bağlantılı değildir · Verilerin cihazından çıkmaz.
      </footer>
    </div>
  );
}

function Loading({ label, pct }: { label: string; pct: number }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-4 py-32 text-center">
      <div className="size-10 animate-spin rounded-full border-[3px] border-secondary border-t-primary" />
      <div>
        <p className="text-lg font-semibold tracking-tight">Verilerin işleniyor</p>
        <p className="text-[15px] text-muted-foreground">{label}…</p>
      </div>
      <Progress value={pct} className="w-56" />
    </div>
  );
}

function SectionLoading() {
  return <div className="mx-auto my-24 size-8 animate-spin rounded-full border-[3px] border-secondary border-t-primary" />;
}

function Dashboard({
  data,
  older,
  onCompare,
  clearCompare,
  onReset,
}: {
  data: ParsedExport;
  older: Lists | null;
  onCompare: (f: File[]) => void;
  clearCompare: () => void;
  onReset: () => void;
}) {
  const interactionMap = useMemo(
    () => (data.interactions ? new Map(data.interactions.accounts.map((a) => [a.username.toLowerCase(), a])) : undefined),
    [data.interactions],
  );
  const sections = [
    { id: "follow", label: "Takip", icon: Users, show: hasLists(data.lists) },
    { id: "interactions", label: "Etkileşim", icon: Heart, show: !!data.interactions },
    { id: "messages", label: "Mesajlar", icon: MessageCircle, show: !!data.messages },
    { id: "threads", label: "Threads", icon: AtSign, show: hasLists(data.threads) },
  ].filter((s) => s.show);

  return (
    <Tabs defaultValue={sections[0]?.id} className="gap-8">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[15px] text-muted-foreground">Merhaba</p>
            <h1 className="text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
              {data.owner ? `@${data.owner}` : "Analizin hazır"}
            </h1>
            <p className="mt-2 text-[15px] text-muted-foreground">
              {fmt(data.files.length)} dosya cihazında işlendi. Sekmeyi kapatınca her şey silinir.
            </p>
          </div>
          <Button variant="secondary" onClick={onReset}>
            <RotateCcw /> Yeni dosya
          </Button>
        </div>
        {sections.length > 1 && (
          <TabsList className="w-full sm:w-fit">
            {sections.map((s) => (
              <TabsTrigger key={s.id} value={s.id} className="flex-1 px-2 sm:flex-none sm:px-4">
                <s.icon /> {s.label}
              </TabsTrigger>
            ))}
          </TabsList>
        )}
      </div>

      <TabsContent value="follow">
        <FollowSection
          lists={data.lists}
          app="instagram"
          interactions={interactionMap}
          compare={{ older, onCompare, clearCompare }}
        />
      </TabsContent>
      {data.interactions && (
        <TabsContent value="interactions">
          <Suspense fallback={<SectionLoading />}>
            <InteractionsSection interactions={data.interactions} lists={data.lists} />
          </Suspense>
        </TabsContent>
      )}
      {data.messages && (
        <TabsContent value="messages">
          <Suspense fallback={<SectionLoading />}>
            <MessagesSection stats={data.messages} />
          </Suspense>
        </TabsContent>
      )}
      <TabsContent value="threads">
        <FollowSection lists={data.threads} app="threads" />
      </TabsContent>
    </Tabs>
  );
}

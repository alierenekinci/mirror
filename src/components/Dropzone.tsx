import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { FolderOpen, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  onFiles: (files: File[]) => void;
  compact?: boolean;
  children?: ReactNode;
}

async function readEntry(entry: FileSystemEntry): Promise<File[]> {
  if (entry.isFile) {
    return new Promise((res) => (entry as FileSystemFileEntry).file((f) => res([f]), () => res([])));
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const all: File[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((res) => reader.readEntries(res, () => res([])));
    if (!batch.length) break;
    for (const e of batch) all.push(...(await readEntry(e)));
  }
  return all;
}

/** Sürükle-bırak alanı. Klasör bırakılırsa içindeki tüm dosyaları toplar. */
export default function Dropzone({ onFiles, compact, children }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    const entries = Array.from(e.dataTransfer.items ?? [])
      .map((i) => i.webkitGetAsEntry?.())
      .filter(Boolean) as FileSystemEntry[];
    if (entries.length) {
      const files = (await Promise.all(entries.map(readEntry))).flat();
      if (files.length) return onFiles(files);
    }
    onFiles(Array.from(e.dataTransfer.files));
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
      className={cn(
        "rounded-3xl text-center transition-all",
        compact ? "border border-dashed p-6" : "bg-card p-10 ring-1 ring-black/[0.04] sm:p-14 dark:ring-white/[0.06] shadow-[0_8px_40px_-16px_rgba(0,0,0,0.12)]",
        over && "scale-[1.01] ring-2 ring-primary bg-primary/[0.04]",
      )}
    >
      <div className="flex flex-col items-center gap-5">
        {!compact && (
          <div className="grid size-16 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Upload className="size-7" strokeWidth={1.75} />
          </div>
        )}
        {children ?? (
          <div className="space-y-1.5">
            <p className="text-xl font-semibold tracking-tight">ZIP dosyanı buraya bırak</p>
            <p className="text-[15px] text-muted-foreground">
              ya da açtığın klasörü veya tek tek HTML/JSON dosyalarını seç
            </p>
          </div>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button size={compact ? "default" : "lg"} onClick={() => fileRef.current?.click()}>
            Dosya seç
          </Button>
          <Button size={compact ? "default" : "lg"} variant="secondary" onClick={() => dirRef.current?.click()}>
            <FolderOpen /> Klasör seç
          </Button>
        </div>
      </div>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept=".zip,.html,.htm,.json"
        className="hidden"
        data-testid={compact ? "compare-input" : "file-input"}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
      <input
        ref={dirRef}
        type="file"
        className="hidden"
        {...{ webkitdirectory: "" }}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
    </div>
  );
}

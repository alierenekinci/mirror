import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { FileArchive, FolderOpen, Loader2, Upload } from "lucide-react";

interface Props {
  onFiles: (files: File[]) => void;
  busy?: boolean;
  compact?: boolean;
  children?: ReactNode;
}

/** Sürükle-bırak alanı. Klasör bırakılırsa içindeki tüm dosyaları toplar. */
export default function Dropzone({ onFiles, busy, compact, children }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const dirRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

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

  async function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    const items = Array.from(e.dataTransfer.items ?? []);
    const entries = items.map((i) => i.webkitGetAsEntry?.()).filter(Boolean) as FileSystemEntry[];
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
      className={`relative rounded-box border-2 border-dashed transition-colors ${
        over ? "border-primary bg-primary/10" : "border-base-300 bg-base-200/50 hover:border-primary/60"
      } ${compact ? "p-5" : "p-10"} text-center`}
    >
      {busy ? (
        <div className="flex flex-col items-center gap-3 py-6">
          <Loader2 className="size-10 animate-spin text-primary" />
          <p className="font-medium">Dosyalar tarayıcında işleniyor…</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          {!compact && (
            <div className="ig-gradient grid size-16 place-items-center rounded-2xl text-white shadow-lg">
              <FileArchive className="size-8" />
            </div>
          )}
          {children ?? (
            <div>
              <p className="text-lg font-semibold">Instagram ZIP dosyanı buraya sürükle</p>
              <p className="text-sm opacity-70">ZIP, açılmış klasör ya da tek tek HTML / JSON dosyaları</p>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-2">
            <button className="btn btn-primary" onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" /> Dosya seç
            </button>
            <button className="btn btn-outline" onClick={() => dirRef.current?.click()}>
              <FolderOpen className="size-4" /> Klasör seç
            </button>
          </div>
        </div>
      )}
      <input
        ref={fileRef}
        type="file"
        multiple
        accept=".zip,.html,.htm,.json"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
      <input
        ref={dirRef}
        type="file"
        className="hidden"
        webkitdirectory=""
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
    </div>
  );
}

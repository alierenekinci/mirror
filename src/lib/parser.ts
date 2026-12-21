import { BlobReader, TextWriter, ZipReader, configure } from "@zip.js/zip.js";
import type { InteractionEvent, InteractionKind, ListKey, Lists, ParsedExport, Progress } from "./types";
import { listKeyOf, mergeInto, parseFollowHtml, parseFollowJson } from "./follow";
import { interactionKindOf, parseInteractionHtml, parseInteractionJson, summarizeInteractions } from "./interactions";
import { conversationIdOf, parseMessageHtml, parseMessageJson, summarizeMessages, type RawConversation } from "./messages";
import { ownerFromHeader } from "./html";

// Web Worker kullanma: her şey ana iş parçacığında, ek kaynak yüklemeden (CSP dostu).
configure({ useWebWorkers: false });

export type FileTask =
  | { type: "list"; app: "instagram" | "threads"; key: ListKey }
  | { type: "interaction"; kind: InteractionKind }
  | { type: "message"; conversation: string };

/** Bir dosyanın ne olduğuna yolundan karar verir; ilgisizse undefined (medya vb. hiç açılmaz). */
export function classify(path: string): FileTask | undefined {
  const p = path.replace(/\\/g, "/");
  const lower = p.toLowerCase();
  if (!/\.(html?|json)$/.test(lower)) return undefined;

  const conversation = conversationIdOf(p);
  if (conversation) return { type: "message", conversation };

  const base = (lower.split("/").pop() ?? "").replace(/\.(html?|json)$/, "");
  const key = listKeyOf(base);
  if (key) {
    if (/(^|\/)threads\//.test(lower)) {
      return ["followers", "following", "recentlyUnfollowed", "receivedRequests", "pending"].includes(key)
        ? { type: "list", app: "threads", key }
        : undefined;
    }
    return { type: "list", app: "instagram", key };
  }
  const kind = interactionKindOf(lower);
  if (kind) return { type: "interaction", kind };
  return undefined;
}

/** Geriye dönük uyumluluk ve testler için: yalnızca Instagram takip listeleri. */
export function classifyFile(path: string): ListKey | undefined {
  const t = classify(path);
  return t?.type === "list" && t.app === "instagram" ? t.key : undefined;
}

interface InputFile { path: string; task: FileTask; size: number; read: () => Promise<string> }

/**
 * Yalnızca gereken dosyaları toplar. ZIP'in tamamı belleğe alınmaz:
 * zip.js içindekiler listesini okur, sadece ilgili girişleri açar (fotoğraf/video hiç okunmaz).
 */
async function collect(files: File[]) {
  const inputs: InputFile[] = [];
  const readers: ZipReader<unknown>[] = [];
  for (const f of files) {
    const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    if (/\.zip$/i.test(f.name)) {
      const reader = new ZipReader(new BlobReader(f));
      readers.push(reader);
      for (const entry of await reader.getEntries()) {
        if (entry.directory || !("getData" in entry)) continue;
        const task = classify(entry.filename);
        if (task) {
          inputs.push({
            path: entry.filename,
            task,
            size: entry.uncompressedSize,
            read: () => entry.getData(new TextWriter()),
          });
        }
      }
    } else {
      const task = classify(path);
      if (task) inputs.push({ path, task, size: f.size, read: () => f.text() });
    }
  }
  return { inputs, close: async () => void (await Promise.all(readers.map((r) => r.close()))) };
}

const LABELS: Record<FileTask["type"], string> = {
  list: "Takip listeleri",
  interaction: "Beğeni ve yorumlar",
  message: "Mesaj istatistikleri",
};

const tick = () => new Promise((r) => setTimeout(r, 0));

/** Seçilen ZIP / HTML / JSON dosyalarını tamamen tarayıcıda işler. */
export async function parseFiles(files: File[], onProgress?: Progress): Promise<ParsedExport> {
  const lists: Lists = {};
  const threads: Lists = {};
  const events: InteractionEvent[] = [];
  const convs = new Map<string, RawConversation>();
  const used: string[] = [];
  let skipped = 0;
  let owner: string | undefined;

  const { inputs, close } = await collect(files);
  // Önce takip listeleri: en önemlisi ve en hızlısı.
  const order: Record<FileTask["type"], number> = { list: 0, interaction: 1, message: 2 };
  inputs.sort((a, b) => order[a.task.type] - order[b.task.type]);
  const totalBytes = inputs.reduce((s, f) => s + f.size, 0) || 1;
  let doneBytes = 0;

  try {
    for (const f of inputs) {
      onProgress?.(LABELS[f.task.type], doneBytes, totalBytes);
      await tick();
      try {
        const content = await f.read();
        const json = /\.json$/i.test(f.path);
        const t = f.task;
        if (!owner && !json) owner = ownerFromHeader(content);
        if (t.type === "list") {
          const target = t.app === "threads" ? threads : lists;
          const isThreads = t.app === "threads";
          mergeInto(target, t.key, json ? parseFollowJson(content, isThreads) : parseFollowHtml(content, isThreads));
        } else if (t.type === "interaction") {
          events.push(...(json ? parseInteractionJson(content, t.kind) : parseInteractionHtml(content, t.kind)));
        } else {
          const c = convs.get(t.conversation) ?? { id: t.conversation, participants: new Set<string>(), messages: [] };
          if (json) {
            const r = parseMessageJson(content);
            c.title ??= r.title;
            r.participants.forEach((p) => c.participants.add(p));
            c.messages.push(...r.messages);
          } else {
            const r = parseMessageHtml(content);
            c.title ??= r.title;
            c.messages.push(...r.messages);
          }
          convs.set(t.conversation, c);
        }
        used.push(f.path);
      } catch {
        skipped++;
      }
      doneBytes += f.size;
    }
  } finally {
    await close();
  }
  onProgress?.("Hazırlanıyor", totalBytes, totalBytes);

  return {
    owner,
    lists,
    threads,
    interactions: summarizeInteractions(events),
    messages: summarizeMessages([...convs.values()]),
    files: used,
    skipped,
  };
}

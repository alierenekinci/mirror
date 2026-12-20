import JSZip from "jszip";
import type { Account, ListKey, Lists, ParsedExport } from "./types";
import { parseExportDate } from "./dates";

/** Dosya adı (uzantısız) → liste eşlemesi. */
const FILE_RULES: Array<[RegExp, ListKey]> = [
  [/^followers(_\d+)?$/, "followers"],
  [/^following$/, "following"],
  [/^pending_follow_requests$/, "pending"],
  [/^recent_follow_requests$/, "recentRequests"],
  [/^recently_unfollowed_(profiles|accounts)$/, "recentlyUnfollowed"],
  [/^removed_suggestions$/, "removedSuggestions"],
  [/^close_friends$/, "closeFriends"],
  [/^blocked_(profiles|accounts)$/, "blocked"],
  [/^restricted_(profiles|accounts)$/, "restricted"],
  [/^hide_story_from$/, "hideStoryFrom"],
];

const RESERVED = new Set([
  "accounts", "explore", "p", "reel", "reels", "stories", "direct", "about", "legal", "developer",
  "web", "_u", "_n", "tv", "challenge", "privacy", "help",
]);

const USERNAME_RE = /^[A-Za-z0-9._]{1,30}$/;
const HREF_RE = /instagram\.com\/(?:_u\/|_n\/)?([A-Za-z0-9._]{1,30})\/?(?:[?#]|$)/i;

export function classifyFile(path: string): ListKey | undefined {
  const base = path.split(/[\\/]/).pop() ?? "";
  const m = base.match(/^(.+)\.(html?|json)$/i);
  if (!m) return undefined;
  const name = m[1].toLowerCase();
  return FILE_RULES.find(([re]) => re.test(name))?.[1];
}

export function usernameFromHref(href: string): string | undefined {
  const m = href.match(HREF_RE);
  if (!m) return undefined;
  const u = m[1];
  return RESERVED.has(u.toLowerCase()) ? undefined : u;
}

function profileUrl(username: string) {
  return `https://www.instagram.com/${encodeURIComponent(username)}/`;
}

// ---------------------------------------------------------------- HTML

/** Instagram HTML dosyasından hesapları çıkarır (eski ve yeni şablonlar). */
export function parseHtml(html: string): Account[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const anchors = Array.from(doc.querySelectorAll<HTMLAnchorElement>("a[href]")).filter((a) =>
    usernameFromHref(a.getAttribute("href") ?? ""),
  );
  const isProfileLink = (el: Element) =>
    el.tagName === "A" && !!usernameFromHref(el.getAttribute("href") ?? "");
  const countLinks = (el: Element) =>
    Array.from(el.querySelectorAll("a[href]")).filter(isProfileLink).length;

  const out: Account[] = [];
  for (const a of anchors) {
    const href = a.getAttribute("href")!;
    const fromHref = usernameFromHref(href)!;
    const text = (a.textContent ?? "").trim();
    const username = USERNAME_RE.test(text) ? text : fromHref;

    // Tek bir profil bağlantısı içeren en geniş ataya kadar çık: kaydın kapsayıcısı.
    let box: Element = a;
    while (box.parentElement && box.parentElement !== doc.body && countLinks(box.parentElement) === 1) {
      box = box.parentElement;
    }

    let dateText: string | undefined;
    for (const el of Array.from(box.querySelectorAll("*"))) {
      if (el.children.length) continue;
      const t = (el.textContent ?? "").trim();
      if (!t || t === username || t === text) continue;
      if (/\d{4}/.test(t) && /\d/.test(t)) {
        dateText = t;
        break;
      }
    }
    out.push({
      username,
      href: profileUrl(username),
      dateText,
      timestamp: dateText ? parseExportDate(dateText) : undefined,
    });
  }
  return out;
}

// ---------------------------------------------------------------- JSON

interface StringListItem { href?: string; value?: string; timestamp?: number }
interface RelItem { title?: string; string_list_data?: StringListItem[] }

/** Instagram JSON dosyasından hesapları çıkarır; yapı ne olursa olsun string_list_data arar. */
export function parseJson(text: string): Account[] {
  const data: unknown = JSON.parse(text);
  const out: Account[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const rel = node as RelItem;
    if (Array.isArray(rel.string_list_data)) {
      for (const s of rel.string_list_data) {
        const username =
          (s.value && USERNAME_RE.test(s.value) ? s.value : undefined) ??
          (rel.title && USERNAME_RE.test(rel.title) ? rel.title : undefined) ??
          (s.href ? usernameFromHref(s.href) : undefined);
        if (!username) continue;
        out.push({
          username,
          href: profileUrl(username),
          timestamp: s.timestamp ? s.timestamp * 1000 : undefined,
        });
      }
      return;
    }
    Object.values(node).forEach(walk);
  };
  walk(data);
  return out;
}

// ---------------------------------------------------------------- birleştirme

function merge(lists: Lists, key: ListKey, accounts: Account[]) {
  const map = new Map((lists[key] ?? []).map((a) => [a.username.toLowerCase(), a]));
  for (const a of accounts) {
    const k = a.username.toLowerCase();
    const prev = map.get(k);
    if (!prev || (!prev.timestamp && a.timestamp)) map.set(k, a);
  }
  lists[key] = Array.from(map.values());
}

interface InputFile { path: string; read: () => Promise<string> }

async function collect(files: File[]): Promise<InputFile[]> {
  const result: InputFile[] = [];
  for (const f of files) {
    const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name;
    if (/\.zip$/i.test(f.name)) {
      const zip = await JSZip.loadAsync(f);
      zip.forEach((p, entry) => {
        if (!entry.dir) result.push({ path: p, read: () => entry.async("string") });
      });
    } else {
      result.push({ path, read: () => f.text() });
    }
  }
  return result;
}

/** Seçilen ZIP / HTML / JSON dosyalarını tamamen tarayıcıda işler. */
export async function parseFiles(files: File[]): Promise<ParsedExport> {
  const lists: Lists = {};
  const used: string[] = [];
  let skipped = 0;

  for (const f of await collect(files)) {
    const key = classifyFile(f.path);
    if (!key) continue;
    try {
      const content = await f.read();
      const accounts = /\.json$/i.test(f.path) ? parseJson(content) : parseHtml(content);
      merge(lists, key, accounts);
      used.push(f.path);
    } catch {
      skipped++;
    }
  }
  return { lists, files: used, skipped };
}

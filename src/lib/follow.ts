import type { Account, ListKey, Lists } from "./types";
import { parseExportDate } from "./dates";
import { USERNAME_RE, OWNER_LABEL_RE, labelValues, recordDateText, records, text, usernameFromHref } from "./html";

/** Dosya adı (uzantısız) → liste eşlemesi. */
const FILE_RULES: Array<[RegExp, ListKey]> = [
  [/^followers(_\d+)?$/, "followers"],
  [/^following$/, "following"],
  [/^pending_follow_requests$/, "pending"],
  [/^recent_follow_requests$/, "recentRequests"],
  [/^follow_requests_you('|’)?ve_received$/, "receivedRequests"],
  [/^recently_unfollowed_(profiles|accounts)$/, "recentlyUnfollowed"],
  [/^removed_suggestions$/, "removedSuggestions"],
  [/^close_friends$/, "closeFriends"],
  [/^blocked_(profiles|accounts)$/, "blocked"],
  [/^restricted_(profiles|accounts)$/, "restricted"],
  [/^hide_story_from$/, "hideStoryFrom"],
];

export function listKeyOf(baseName: string): ListKey | undefined {
  return FILE_RULES.find(([re]) => re.test(baseName))?.[1];
}

export function profileUrl(username: string, threads = false) {
  return threads
    ? `https://www.threads.com/@${encodeURIComponent(username)}`
    : `https://www.instagram.com/${encodeURIComponent(username)}/`;
}

function account(username: string, name: string | undefined, dateText: string | undefined, timestamp: number | undefined, threads: boolean): Account {
  const n = name?.trim();
  return {
    username,
    name: n && n.toLowerCase() !== username.toLowerCase() ? n : undefined,
    href: profileUrl(username, threads),
    dateText,
    timestamp: timestamp ?? (dateText ? parseExportDate(dateText) : undefined),
  };
}

/** Instagram/Threads HTML takip listesinden hesapları çıkarır (bağlantılı ve tablolu şablonlar). */
export function parseFollowHtml(html: string, threads = false): Account[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: Account[] = [];

  for (const box of records(doc)) {
    // 1) Bağlantılı şablon: followers_1.html, following.html
    const link = Array.from(box.querySelectorAll("a[href]")).find((a) => usernameFromHref(a.getAttribute("href") ?? ""));
    let username: string | undefined;
    let name: string | undefined;
    if (link) {
      const t = text(link);
      username = USERNAME_RE.test(t) ? t : usernameFromHref(link.getAttribute("href")!);
      name = text(box.querySelector("h2")) || undefined;
    } else {
      // 2) Tablolu şablon: blocked_profiles, pending_follow_requests…
      for (const [label, value] of labelValues(box)) {
        if (!username && OWNER_LABEL_RE.test(label) && USERNAME_RE.test(value)) username = value;
        else if (!name && value && !OWNER_LABEL_RE.test(label)) name = value;
      }
    }
    if (!username) continue;
    out.push(account(username, name, recordDateText(box, new Set([username, name ?? ""])), undefined, threads));
  }
  return out;
}

interface StringListItem { href?: string; value?: string; timestamp?: number }
interface RelItem { title?: string; string_list_data?: StringListItem[] }

/** JSON takip listesi; yapı ne olursa olsun string_list_data arar. */
export function parseFollowJson(content: string, threads = false): Account[] {
  const data: unknown = JSON.parse(content);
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
        out.push(account(username, undefined, undefined, s.timestamp ? s.timestamp * 1000 : undefined, threads));
      }
      return;
    }
    Object.values(node).forEach(walk);
  };
  walk(data);
  return out;
}

export function mergeInto(lists: Lists, key: ListKey, accounts: Account[]) {
  const map = new Map((lists[key] ?? []).map((a) => [a.username.toLowerCase(), a]));
  for (const a of accounts) {
    const k = a.username.toLowerCase();
    const prev = map.get(k);
    map.set(k, prev ? { ...prev, name: prev.name ?? a.name, timestamp: prev.timestamp ?? a.timestamp, dateText: prev.dateText ?? a.dateText } : a);
  }
  lists[key] = Array.from(map.values());
}

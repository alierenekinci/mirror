import type { AccountInteractions, InteractionEvent, InteractionKind, Interactions } from "./types";
import { parseExportDate } from "./dates";
import {
  OWNER_LABEL_RE, USERNAME_RE, fixMojibake, labelValues, recordDateText, records, text, usernameFromHref, usernameFromStoryHref,
} from "./html";

/** Yol → etkileşim türü. Yalnızca your_instagram_activity altındaki dosyalar. */
export function interactionKindOf(path: string): InteractionKind | undefined {
  const p = path.toLowerCase().replace(/\\/g, "/");
  if (/(^|\/)threads\//.test(p)) return undefined;
  const base = (p.split("/").pop() ?? "").replace(/\.(html?|json)$/, "");
  if (base === "liked_posts") return "postLikes";
  if (base === "liked_comments") return "commentLikes";
  if (/^(post_comments(_\d+)?|reels_comments)$/.test(base)) return "comments";
  if (!/story_interactions\//.test(p)) return undefined;
  if (base === "story_likes") return "storyLikes";
  if (base === "stories_viewed") return "storyViews";
  if (/^(polls|quizzes|emoji_sliders|questions|countdowns|story_reaction_sticker_reactions|emoji_story_reactions|avatar_story_reactions|question_music_response)$/.test(base)) {
    return "storyReactions";
  }
  return undefined;
}

/** HTML etkileşim dosyası → kime ve ne zaman. Yorum/mesaj metni okunmaz. */
export function parseInteractionHtml(html: string, kind: InteractionKind): InteractionEvent[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const out: InteractionEvent[] = [];
  for (const box of records(doc)) {
    let username: string | undefined;
    let name: string | undefined;
    for (const [label, value] of labelValues(box)) {
      if (!username && OWNER_LABEL_RE.test(label) && USERNAME_RE.test(value)) username = value;
      else if (!name && /^(ad|name|isim)$/i.test(label) && value) name = value;
    }
    if (!username) {
      // liked_comments: <h2>kullanıcı</h2>; hikâye bağlantısı: /stories/<kullanıcı>/…
      const h2 = text(box.querySelector("h2"));
      if (USERNAME_RE.test(h2)) username = h2;
    }
    if (!username) {
      for (const a of Array.from(box.querySelectorAll("a[href]"))) {
        const href = a.getAttribute("href") ?? "";
        username = usernameFromStoryHref(href) ?? usernameFromHref(href);
        if (username) break;
      }
    }
    const dt = recordDateText(box, new Set([username ?? "", name ?? ""]));
    out.push({ kind, username, name, timestamp: dt ? parseExportDate(dt) : undefined });
  }
  return out;
}

/** JSON etkileşim dosyası (eski string_list_data ve yeni label_values biçimleri). */
export function parseInteractionJson(content: string, kind: InteractionKind): InteractionEvent[] {
  const data: unknown = JSON.parse(content);
  const out: InteractionEvent[] = [];
  const asUser = (v: unknown) => (typeof v === "string" && USERNAME_RE.test(v) ? v : undefined);

  const findLabelUser = (node: unknown): string | undefined => {
    if (Array.isArray(node)) {
      for (const n of node) {
        const u = findLabelUser(n);
        if (u) return u;
      }
      return undefined;
    }
    if (!node || typeof node !== "object") return undefined;
    const o = node as Record<string, unknown>;
    if (typeof o.label === "string" && OWNER_LABEL_RE.test(o.label)) {
      const u = asUser(o.value);
      if (u) return u;
    }
    for (const v of Object.values(o)) {
      const u = findLabelUser(v);
      if (u) return u;
    }
    return undefined;
  };

  const walk = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const o = node as Record<string, unknown>;
    const sld = o.string_list_data as Array<{ href?: string; value?: string; timestamp?: number }> | undefined;
    const smd = o.string_map_data as Record<string, { value?: string; timestamp?: number }> | undefined;
    if (Array.isArray(sld) || smd || Array.isArray(o.label_values)) {
      let username = asUser(o.title);
      let ts: number | undefined = typeof o.timestamp === "number" ? o.timestamp : undefined;
      if (smd) {
        for (const [k, v] of Object.entries(smd)) {
          if (!username && OWNER_LABEL_RE.test(k)) username = asUser(v?.value);
          if (!ts && v?.timestamp) ts = v.timestamp;
        }
      }
      if (Array.isArray(sld) && sld[0]) {
        ts ??= sld[0].timestamp;
        username ??= sld[0].href ? usernameFromStoryHref(sld[0].href) : undefined;
      }
      username ??= findLabelUser(o.label_values);
      out.push({ kind, username: username ? fixMojibake(username) : undefined, timestamp: ts ? ts * 1000 : undefined });
      return;
    }
    Object.values(o).forEach(walk);
  };
  walk(data);
  return out;
}

const monthKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

/** Olayları hesap ve ay bazında toplar. */
export function summarizeInteractions(events: InteractionEvent[]): Interactions | null {
  if (!events.length) return null;
  const totals: Interactions["totals"] = {};
  const byAcc = new Map<string, AccountInteractions>();
  const byMonth = new Map<string, Interactions["monthly"][number]>();

  for (const e of events) {
    totals[e.kind] = (totals[e.kind] ?? 0) + 1;
    if (e.username) {
      const k = e.username.toLowerCase();
      const acc = byAcc.get(k) ?? { username: e.username, counts: {}, total: 0 };
      acc.counts[e.kind] = (acc.counts[e.kind] ?? 0) + 1;
      acc.total++;
      acc.name ??= e.name;
      if (e.timestamp && (!acc.last || e.timestamp > acc.last)) acc.last = e.timestamp;
      byAcc.set(k, acc);
    }
    if (e.timestamp) {
      const m = monthKey(e.timestamp);
      const row = byMonth.get(m) ?? { month: m };
      row[e.kind] = (row[e.kind] ?? 0) + 1;
      byMonth.set(m, row);
    }
  }
  return {
    totals,
    accounts: Array.from(byAcc.values()).sort((a, b) => b.total - a.total),
    monthly: Array.from(byMonth.values()).sort((a, b) => a.month.localeCompare(b.month)),
  };
}

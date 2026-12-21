import type { Conversation, MessageStats } from "./types";
import { parseExportDate } from "./dates";
import { fixMojibake, recordDateText, records, text } from "./html";

/** messages/inbox/<konuşma>/message_N.(html|json) → konuşma kimliği */
export function conversationIdOf(path: string): string | undefined {
  const m = path.replace(/\\/g, "/").match(/messages\/inbox\/([^/]+)\/message_\d+\.(html?|json)$/i);
  return m?.[1];
}

/** Ham mesaj: yalnızca gönderen adı ve zaman. Mesaj metni hiç okunmaz. */
export interface RawMessage { sender: string; timestamp?: number }
export interface RawConversation { id: string; title?: string; participants: Set<string>; messages: RawMessage[] }

export function parseMessageHtml(html: string): { title?: string; messages: RawMessage[] } {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const title = text(doc.querySelector("header h1, h1")) || undefined;
  const messages: RawMessage[] = [];
  for (const box of records(doc)) {
    const sender = text(box.querySelector("h2"));
    if (!sender) continue;
    // Tarih kutusu genellikle ._a6-o; yoksa son tarih benzeri metin.
    const dt = text(box.querySelector("._a6-o")) || recordDateText(box);
    messages.push({ sender, timestamp: dt ? parseExportDate(dt) : undefined });
  }
  return { title, messages };
}

export function parseMessageJson(content: string): { title?: string; participants: string[]; messages: RawMessage[] } {
  const d = JSON.parse(content) as {
    title?: string;
    participants?: Array<{ name?: string }>;
    messages?: Array<{ sender_name?: string; timestamp_ms?: number }>;
  };
  return {
    title: d.title ? fixMojibake(d.title) : undefined,
    participants: (d.participants ?? []).map((p) => fixMojibake(p.name ?? "")).filter(Boolean),
    messages: (d.messages ?? [])
      .filter((m) => m.sender_name)
      .map((m) => ({ sender: fixMojibake(m.sender_name!), timestamp: m.timestamp_ms })),
  };
}

const monthKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function summarizeMessages(convs: RawConversation[]): MessageStats | null {
  const withMsgs = convs.filter((c) => c.messages.length);
  if (!withMsgs.length) return null;

  // "Ben": en çok konuşmada gönderen olarak geçen isim.
  const seenIn = new Map<string, number>();
  for (const c of withMsgs) {
    for (const s of new Set(c.messages.map((m) => m.sender))) seenIn.set(s, (seenIn.get(s) ?? 0) + 1);
  }
  const me = [...seenIn.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const meCount = seenIn.get(me ?? "") ?? 0;
  const confidentMe = withMsgs.length === 1 ? undefined : meCount >= Math.max(2, withMsgs.length * 0.5) ? me : undefined;

  const hours = new Array(24).fill(0);
  const weekdays = new Array(7).fill(0);
  const months = new Map<string, { month: string; mine: number; theirs: number }>();
  let total = 0;
  let mine = 0;

  const conversations: Conversation[] = withMsgs.map((c) => {
    const participants = new Set([...c.participants, ...c.messages.map((m) => m.sender)]);
    const others = [...participants].filter((p) => p !== confidentMe);
    let cMine = 0;
    let first: number | undefined;
    let last: number | undefined;
    for (const m of c.messages) {
      const isMine = m.sender === confidentMe;
      if (isMine) cMine++;
      if (m.timestamp) {
        first = first === undefined ? m.timestamp : Math.min(first, m.timestamp);
        last = last === undefined ? m.timestamp : Math.max(last, m.timestamp);
        const d = new Date(m.timestamp);
        hours[d.getHours()]++;
        weekdays[(d.getDay() + 6) % 7]++;
        const k = monthKey(m.timestamp);
        const row = months.get(k) ?? { month: k, mine: 0, theirs: 0 };
        if (isMine) row.mine++;
        else row.theirs++;
        months.set(k, row);
      }
    }
    total += c.messages.length;
    mine += cMine;
    return {
      id: c.id,
      title: c.title || others.join(", ") || c.id,
      isGroup: others.length > 1,
      participants: others,
      total: c.messages.length,
      mine: cMine,
      first,
      last,
    };
  });

  return {
    me: confidentMe,
    total,
    mine,
    conversations: conversations.sort((a, b) => b.total - a.total),
    monthly: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
    hours,
    weekdays,
  };
}

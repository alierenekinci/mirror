export interface Account {
  username: string;
  /** Görünen ad (dosyada varsa). */
  name?: string;
  href: string;
  /** Unix ms. HTML dışa aktarımlarında tarih çözülemezse boş kalır. */
  timestamp?: number;
  /** Dosyada yazan ham tarih metni. */
  dateText?: string;
}

export type ListKey =
  | "followers"
  | "following"
  | "pending"
  | "recentRequests"
  | "receivedRequests"
  | "recentlyUnfollowed"
  | "removedSuggestions"
  | "closeFriends"
  | "blocked"
  | "restricted"
  | "hideStoryFrom";

export type Lists = Partial<Record<ListKey, Account[]>>;

export const LIST_LABELS: Record<ListKey, string> = {
  followers: "Takipçiler",
  following: "Takip edilenler",
  pending: "Bekleyen istekler",
  recentRequests: "Son gönderilen istekler",
  receivedRequests: "Gelen istekler",
  recentlyUnfollowed: "Yakında takipten çıktıkların",
  removedSuggestions: "Kaldırılan öneriler",
  closeFriends: "Yakın arkadaşlar",
  blocked: "Engellenenler",
  restricted: "Kısıtlananlar",
  hideStoryFrom: "Hikâye gizlenenler",
};

// ---------------------------------------------------------------- etkileşimler

export type InteractionKind = "postLikes" | "storyLikes" | "comments" | "commentLikes" | "storyReactions" | "storyViews";

export const INTERACTION_LABELS: Record<InteractionKind, string> = {
  postLikes: "Gönderi beğenisi",
  storyLikes: "Hikâye beğenisi",
  comments: "Yorum",
  commentLikes: "Yorum beğenisi",
  storyReactions: "Hikâye tepkisi",
  storyViews: "Hikâye izleme",
};

/** Etkileşim kaydı: kime, ne zaman. İçerik (yorum metni vb.) tutulmaz. */
export interface InteractionEvent {
  kind: InteractionKind;
  username?: string;
  name?: string;
  timestamp?: number;
}

export interface AccountInteractions {
  username: string;
  name?: string;
  counts: Partial<Record<InteractionKind, number>>;
  total: number;
  last?: number;
}

export interface Interactions {
  totals: Partial<Record<InteractionKind, number>>;
  /** Etkileşim sayısına göre azalan sırada. */
  accounts: AccountInteractions[];
  /** "2026-03" → türe göre sayı */
  monthly: Array<{ month: string } & Partial<Record<InteractionKind, number>>>;
}

// ---------------------------------------------------------------- mesajlar

export interface Conversation {
  id: string;
  title: string;
  isGroup: boolean;
  participants: string[];
  total: number;
  mine: number;
  first?: number;
  last?: number;
}

export interface MessageStats {
  /** Senin görünen adın (en çok konuşmada gönderen olarak geçen isim). */
  me?: string;
  total: number;
  mine: number;
  conversations: Conversation[];
  monthly: Array<{ month: string; mine: number; theirs: number }>;
  /** 0–23 saat dilimine göre mesaj sayısı */
  hours: number[];
  /** Pazartesi=0 … Pazar=6 */
  weekdays: number[];
}

// ---------------------------------------------------------------- bütün

export interface ParsedExport {
  /** Dosya başlığından okunan hesap adı (varsa). */
  owner?: string;
  lists: Lists;
  threads: Lists;
  interactions: Interactions | null;
  messages: MessageStats | null;
  files: string[];
  skipped: number;
}

export type Progress = (label: string, done: number, total: number) => void;

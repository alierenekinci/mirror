export interface Account {
  username: string;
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
  | "recentlyUnfollowed"
  | "removedSuggestions"
  | "closeFriends"
  | "blocked"
  | "restricted"
  | "hideStoryFrom";

export type Lists = Partial<Record<ListKey, Account[]>>;

export interface ParsedExport {
  lists: Lists;
  /** Tanınıp okunan dosyalar. */
  files: string[];
  /** Okunan ama tanınmayan / boş dosya sayısı. */
  skipped: number;
}

export const LIST_LABELS: Record<ListKey, string> = {
  followers: "Takipçiler",
  following: "Takip edilenler",
  pending: "Bekleyen istekler",
  recentRequests: "Son gönderilen istekler",
  recentlyUnfollowed: "Yakında takipten çıktıkların",
  removedSuggestions: "Kaldırılan öneriler",
  closeFriends: "Yakın arkadaşlar",
  blocked: "Engellenenler",
  restricted: "Kısıtlananlar",
  hideStoryFrom: "Hikâye gizlenenler",
};

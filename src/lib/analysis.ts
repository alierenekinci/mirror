import type { Account, Lists } from "./types";

const key = (a: Account) => a.username.toLowerCase();

function minus(a: Account[] = [], b: Account[] = []) {
  const s = new Set(b.map(key));
  return a.filter((x) => !s.has(key(x)));
}

function intersect(a: Account[] = [], b: Account[] = []) {
  const s = new Set(b.map(key));
  return a.filter((x) => s.has(key(x)));
}

export interface Analysis {
  notFollowingBack: Account[];
  fans: Account[];
  mutual: Account[];
}

export function analyze(lists: Lists): Analysis {
  return {
    notFollowingBack: minus(lists.following, lists.followers),
    fans: minus(lists.followers, lists.following),
    mutual: intersect(lists.following, lists.followers),
  };
}

export interface Comparison {
  lostFollowers: Account[];
  newFollowers: Account[];
  unfollowedByYou: Account[];
  newFollowing: Account[];
}

/** Eski ve yeni dışa aktarımı karşılaştırır. */
export function compare(older: Lists, newer: Lists): Comparison {
  return {
    lostFollowers: minus(older.followers, newer.followers),
    newFollowers: minus(newer.followers, older.followers),
    unfollowedByYou: minus(older.following, newer.following),
    newFollowing: minus(newer.following, older.following),
  };
}

export function toCsv(accounts: Account[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = accounts.map((a) =>
    [a.username, a.href, a.timestamp ? new Date(a.timestamp).toISOString() : a.dateText ?? ""].map(esc).join(","),
  );
  return ["username,profile_url,date", ...rows].join("\n");
}

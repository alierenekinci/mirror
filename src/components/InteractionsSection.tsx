import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Search } from "lucide-react";
import type { Account, AccountInteractions, InteractionKind, Interactions, Lists } from "@/lib/types";
import { INTERACTION_LABELS } from "@/lib/types";
import { analyze } from "@/lib/analysis";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import AccountList from "./AccountList";
import { Avatar, ChartTooltip, EmptyState, Legend, StatStrip, monthLabel } from "./shared";
import { fmt } from "@/lib/utils";

const KINDS: InteractionKind[] = ["postLikes", "storyLikes", "comments", "storyReactions", "commentLikes", "storyViews"];
const COLORS: Record<InteractionKind, string> = {
  postLikes: "var(--chart-2)",
  storyLikes: "var(--chart-3)",
  comments: "var(--chart-1)",
  storyReactions: "var(--chart-5)",
  commentLikes: "var(--chart-4)",
  storyViews: "var(--chart-6)",
};
const PLURAL: Record<InteractionKind, string> = {
  postLikes: "beğeni",
  storyLikes: "hikâye beğenisi",
  comments: "yorum",
  storyReactions: "hikâye tepkisi",
  commentLikes: "yorum beğenisi",
  storyViews: "hikâye izleme",
};

type Range = "12" | "36" | "all";

function fillMonths(rows: Interactions["monthly"], range: Range) {
  if (!rows.length) return [];
  const [fy, fm] = rows[0].month.split("-").map(Number);
  const now = new Date();
  const out: Interactions["monthly"] = [];
  const map = new Map(rows.map((r) => [r.month, r]));
  for (let y = fy, m = fm; y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth() + 1); m === 12 ? (y++, (m = 1)) : m++) {
    const k = `${y}-${String(m).padStart(2, "0")}`;
    out.push(map.get(k) ?? { month: k });
  }
  return range === "all" ? out : out.slice(-Number(range));
}

interface Props {
  interactions: Interactions;
  lists: Lists;
}

export default function InteractionsSection({ interactions, lists }: Props) {
  const { totals, accounts } = interactions;
  const present = KINDS.filter((k) => totals[k]);
  const [range, setRange] = useState<Range>("36");
  const [kind, setKind] = useState<InteractionKind | "all">("all");

  const map = useMemo(() => new Map(accounts.map((a) => [a.username.toLowerCase(), a])), [accounts]);
  const followers = useMemo(() => new Set((lists.followers ?? []).map((a) => a.username.toLowerCase())), [lists]);
  const following = useMemo(() => new Set((lists.following ?? []).map((a) => a.username.toLowerCase())), [lists]);
  const a = useMemo(() => analyze(lists), [lists]);

  const silent = useMemo(() => (lists.following ?? []).filter((x) => !map.has(x.username.toLowerCase())), [lists, map]);
  const oneSided = useMemo(() => a.notFollowingBack.filter((x) => map.has(x.username.toLowerCase())), [a, map]);

  const chart = useMemo(() => fillMonths(interactions.monthly, range), [interactions.monthly, range]);
  const chartKinds = present.filter((k) => k !== "storyViews");
  const total = present.reduce((s, k) => s + (totals[k] ?? 0), 0);

  const metaValue = (x: Account) => map.get(x.username.toLowerCase())?.total ?? 0;
  const meta = (x: Account) => <Badge variant="secondary">{fmt(metaValue(x))} etkileşim</Badge>;

  return (
    <div className="flex flex-col gap-6">
      <StatStrip
        items={[
          { id: "all", label: "Toplam etkileşim", value: total },
          ...present.slice(0, 4).map((k) => ({ id: k, label: INTERACTION_LABELS[k], value: totals[k] ?? 0 })),
        ]}
      />

      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle>Zaman içinde etkileşimin</CardTitle>
            <CardDescription>Aylık beğeni, yorum ve hikâye tepkileri</CardDescription>
          </div>
          <Tabs value={range} onValueChange={(v) => setRange(v as Range)}>
            <TabsList>
              <TabsTrigger value="12">1 yıl</TabsTrigger>
              <TabsTrigger value="36">3 yıl</TabsTrigger>
              <TabsTrigger value="all">Tümü</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -16, right: 4, top: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(m: string) => monthLabel(m)}
                  minTickGap={24}
                  tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.6 }}
                  content={<ChartTooltip names={INTERACTION_LABELS} labelFormatter={(m) => monthLabel(m, true)} />}
                />
                {chartKinds.map((k, i) => (
                  <Bar key={k} dataKey={k} stackId="a" fill={COLORS[k]} radius={i === chartKinds.length - 1 ? [4, 4, 0, 0] : 0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Legend items={chartKinds.map((k) => ({ label: INTERACTION_LABELS[k], color: COLORS[k] }))} />
        </CardContent>
      </Card>

      <Tabs defaultValue="top">
        <TabsList className="max-w-full overflow-x-auto [scrollbar-width:none]">
          <TabsTrigger value="top">En çok etkileştiklerin</TabsTrigger>
          <TabsTrigger value="oneSided">Tek taraflı ilgi · {fmt(oneSided.length)}</TabsTrigger>
          <TabsTrigger value="silent">Hiç etkileşmediklerin · {fmt(silent.length)}</TabsTrigger>
        </TabsList>
        <TabsContent value="top">
          <TopAccounts
            accounts={accounts}
            kind={kind}
            setKind={setKind}
            present={present}
            followers={followers}
            following={following}
          />
        </TabsContent>
        <TabsContent value="oneSided">
          <AccountList
            title="Tek taraflı ilgi"
            description="Beğendiğin, yorum yaptığın ya da hikâyelerine tepki verdiğin ama seni geri takip etmeyen hesaplar."
            accounts={oneSided}
            fileSlug="tek-tarafli-ilgi"
            meta={meta}
            metaValue={metaValue}
          />
        </TabsContent>
        <TabsContent value="silent">
          <AccountList
            title="Hiç etkileşmediklerin"
            description="Takip ettiğin ama dışa aktarımda hiçbir beğeni, yorum ya da hikâye etkileşimin görünmeyen hesaplar."
            accounts={silent}
            fileSlug="hic-etkilesmediklerin"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TopAccounts({
  accounts,
  kind,
  setKind,
  present,
  followers,
  following,
}: {
  accounts: AccountInteractions[];
  kind: InteractionKind | "all";
  setKind: (k: InteractionKind | "all") => void;
  present: InteractionKind[];
  followers: Set<string>;
  following: Set<string>;
}) {
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(30);
  const score = (x: AccountInteractions) => (kind === "all" ? x.total : x.counts[kind] ?? 0);
  const ranked = useMemo(() => {
    const needle = q.trim().toLowerCase().replace(/^@/, "");
    return accounts
      .filter((x) => score(x) > 0)
      .sort((a, b) => score(b) - score(a))
      .map((x, i) => ({ ...x, rank: i + 1 }))
      .filter((x) => !needle || x.username.toLowerCase().includes(needle) || x.name?.toLowerCase().includes(needle));
  }, [accounts, kind, q]);
  const max = ranked[0] ? score(ranked[0]) : 1;

  return (
    <Card className="gap-4 pb-2">
      <div className="flex flex-col gap-2 px-6 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" className="pl-10" placeholder="Ara" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={kind} onValueChange={(v) => setKind(v as InteractionKind | "all")}>
          <SelectTrigger className="sm:w-56" aria-label="Etkileşim türü">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm etkileşimler</SelectItem>
            {present.map((k) => (
              <SelectItem key={k} value={k}>
                {INTERACTION_LABELS[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {ranked.length === 0 ? (
        <EmptyState>Sonuç yok.</EmptyState>
      ) : (
        <ol className="px-3">
          {ranked.slice(0, limit).map((x) => {
            const k = x.username.toLowerCase();
            const rel = following.has(k)
              ? followers.has(k)
                ? null
                : <Badge variant="destructive">Seni takip etmiyor</Badge>
              : followers.has(k)
                ? <Badge variant="secondary">Takip etmiyorsun</Badge>
                : null;
            const breakdown = present
              .filter((p) => x.counts[p])
              .sort((a, b) => (x.counts[b] ?? 0) - (x.counts[a] ?? 0))
              .slice(0, 3)
              .map((p) => `${fmt(x.counts[p]!)} ${PLURAL[p]}`)
              .join(" · ");
            return (
              <li key={k}>
                <a
                  href={`https://www.instagram.com/${encodeURIComponent(x.username)}/`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-accent/60"
                >
                  <span className="w-6 shrink-0 text-right text-[13px] font-medium text-muted-foreground tabular-nums">{x.rank}</span>
                  <Avatar name={x.name || x.username} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[15px] font-medium">@{x.username}</span>
                      {rel}
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-secondary">
                      <div className="h-full rounded-full bg-primary/70" style={{ width: `${(score(x) / max) * 100}%` }} />
                    </div>
                    <div className="mt-1 truncate text-xs text-muted-foreground">{breakdown}</div>
                  </div>
                  <span className="text-lg font-semibold tabular-nums">{fmt(score(x))}</span>
                </a>
              </li>
            );
          })}
        </ol>
      )}
      {ranked.length > limit && (
        <div className="flex justify-center pb-4">
          <Button variant="secondary" size="sm" onClick={() => setLimit(limit + 60)}>
            Daha fazla göster · {fmt(ranked.length - limit)}
          </Button>
        </div>
      )}
    </Card>
  );
}
